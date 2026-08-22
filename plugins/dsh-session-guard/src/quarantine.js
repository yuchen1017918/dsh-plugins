/**
 * Quarantine store: isolate broken session artifacts instead of letting one
 * corrupt file take down the whole session list.
 *
 * Files are RENAMED into the quarantine directory (never deleted by a sweep),
 * keeping the original bytes for manual repair or explicit restore. Every
 * action lands in a JSONL ledger. All filesystem work is best-effort:
 * quarantine failures must never break the approval/write paths they guard.
 */

import { mkdir, readdir, rename, rm, appendFile, stat, readFile } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { probeArtifact } from './probe.js'

/** Default quarantine dir: `~/.dsh/session-quarantine`. */
export function defaultQuarantineDir() {
  return path.join(os.homedir(), '.dsh', 'session-quarantine')
}

/** Encode a relative source path into a flat quarantine filename. */
export function quarantineName(relativePath, timestamp = Date.now()) {
  const flat = relativePath.split(path.sep).join('__')
  const ext = flat.endsWith('.jsonl.zstd') ? '.jsonl.zstd' : '.jsonl'
  const stem = flat.slice(0, -ext.length)
  return `${stem}--${timestamp}${ext}`
}

export class QuarantineStore {
  /**
   * @param {object} opts
   * @param {string} [opts.dir] quarantine directory (default `~/.dsh/session-quarantine`).
   * @param {{ warn(message: string): void } | undefined} [opts.logger] optional logger.
   */
  constructor({ dir, logger } = {}) {
    this.dir = dir || defaultQuarantineDir()
    this.ledgerPath = path.join(this.dir, 'ledger.jsonl')
    this.logger = logger
    this.ready = mkdir(this.dir, { recursive: true }).catch((error) => {
      this.warn(`quarantine directory setup failed: ${error.message}`)
    })
  }

  warn(message) {
    if (this.logger && typeof this.logger.warn === 'function') {
      this.logger.warn(`[session-guard] ${message}`)
    }
  }

  /** @param {object} entry ledger record fields (ts added here). */
  async record(entry) {
    try {
      await this.ready
      const line = JSON.stringify({ ts: new Date().toISOString(), ...entry }) + '\n'
      await appendFile(this.ledgerPath, line, 'utf8')
    } catch (error) {
      this.warn(`ledger write failed: ${error.message}`)
    }
  }

  /**
   * Rename one artifact into quarantine and record the action.
   * @param {string} sourcePath absolute artifact path.
   * @param {string} sessionsRoot root that makes `sourcePath` relative.
   * @param {string} reason classification.
   * @returns {Promise<boolean>} true when the file was actually moved.
   */
  async quarantine(sourcePath, sessionsRoot, reason) {
    try {
      await this.ready
      await stat(sourcePath) // throws ENOENT when already handled
      const relative = path.relative(sessionsRoot, sourcePath)
      const target = path.join(this.dir, quarantineName(relative))
      await rename(sourcePath, target)
      await this.record({ action: 'quarantine', source: sourcePath, target, reason })
      this.warn(`quarantined corrupt session artifact: ${sourcePath} (${reason})`)
      return true
    } catch (error) {
      if (error && error.code === 'ENOENT') return false // already gone: not an error
      this.warn(`quarantine failed for ${sourcePath}: ${error.message}`)
      return false
    }
  }

  /**
   * Scan a sessions root for `session.jsonl`/`session.jsonl.zstd` artifacts
   * and quarantine every artifact whose probe fails.
   *
   * @param {string} sessionsRoot absolute backend root (`~/.dsh/sessions`).
   * @param {{ maxProbeBytes?: number }} [options]
   * @returns {Promise<{ scanned: number, quarantined: { source: string, target: string, reason: string }[] }>}
   */
  async sweep(sessionsRoot, options = {}) {
    const maxProbeBytes = Number.isFinite(options.maxProbeBytes) && options.maxProbeBytes > 0
      ? options.maxProbeBytes
      : 262144
    const result = { scanned: 0, quarantined: [] }
    let entries = []
    try {
      entries = await readdir(sessionsRoot, { withFileTypes: true })
    } catch (error) {
      if (error && error.code === 'ENOENT') return result // nothing materialized yet
      this.warn(`sweep cannot read sessions root: ${error.message}`)
      return result
    }
    for (const project of entries) {
      if (!project.isDirectory()) continue
      const projectDir = path.join(sessionsRoot, project.name)
      let sessions = []
      try {
        sessions = await readdir(projectDir, { withFileTypes: true })
      } catch {
        continue
      }
      for (const session of sessions) {
        if (!session.isDirectory()) continue
        const sessionDir = path.join(projectDir, session.name)
        for (const filename of ['session.jsonl.zstd', 'session.jsonl']) {
          const artifact = path.join(sessionDir, filename)
          let exists = true
          try {
            await stat(artifact)
          } catch {
            exists = false
          }
          if (!exists) continue
          result.scanned += 1
          const probe = await probeArtifact(artifact, maxProbeBytes)
          if (probe.ok) continue
          const moved = await this.quarantine(artifact, sessionsRoot, probe.reason)
          if (moved) {
            result.quarantined.push({ source: artifact, target: path.join(this.dir, quarantineName(path.relative(sessionsRoot, artifact))), reason: probe.reason })
          }
        }
      }
    }
    return result
  }

  /** List quarantined files with their ledger metadata. */
  async list() {
    try {
      await this.ready
      const entries = await readdir(this.dir)
      return entries.filter((name) => name !== 'ledger.jsonl'
        && (name.endsWith('.jsonl.zstd') || name.endsWith('.jsonl')))
        .sort()
        .map((name) => ({ name, path: path.join(this.dir, name) }))
    } catch (error) {
      this.warn(`quarantine list failed: ${error.message}`)
      return []
    }
  }

  /**
   * Move a quarantined file back to its original location (explicit user
   * action; the file was broken when quarantined).
   * @param {string} name quarantine filename.
   * @returns {Promise<{ restored: boolean, reason?: string }>}
   */
  async restore(name) {
    if (typeof name !== 'string' || name.includes('/') || name.includes('\\') || name.includes('..')) {
      return { restored: false, reason: 'invalid quarantine name' }
    }
    const from = path.join(this.dir, name)
    const { source } = await this.readLedgerSource(from)
    try {
      await stat(from)
    } catch {
      return { restored: false, reason: 'file not found in quarantine' }
    }
    try {
      await mkdir(path.dirname(source), { recursive: true })
      await rename(from, source)
      await this.record({ action: 'restore', source: from, target: source })
      return { restored: true, to: source }
    } catch (error) {
      return { restored: false, reason: `restore failed: ${error.message}` }
    }
  }

  /** Permanently delete one quarantined file (explicit destructive action). */
  async purge(name) {
    if (typeof name !== 'string' || name.includes('/') || name.includes('\\') || name.includes('..')) {
      return { purged: false, reason: 'invalid quarantine name' }
    }
    const target = path.join(this.dir, name)
    try {
      await stat(target)
    } catch {
      return { purged: false, reason: 'file not found in quarantine' }
    }
    try {
      await rm(target)
      await this.record({ action: 'purge', target })
      return { purged: true }
    } catch (error) {
      return { purged: false, reason: `purge failed: ${error.message}` }
    }
  }

  /** Find the original source path recorded for a quarantined file. */
  async readLedgerSource(quarantinedPath) {
    const defaultSource = ''
    try {
      await this.ready
      let content = ''
      try {
        content = await readFile(this.ledgerPath, 'utf8')
      } catch {
        return { source: defaultSource }
      }
      const name = path.basename(quarantinedPath)
      for (const line of content.split('\n').reverse()) {
        if (line.trim() === '') continue
        const row = JSON.parse(line)
        if (row.target && row.target.endsWith(name)) return { source: row.source || defaultSource }
      }
      return { source: defaultSource }
    } catch {
      return { source: defaultSource }
    }
  }

  /** Aggregate counts for the doctor tool. */
  async status() {
    const files = await this.list()
    return { quarantinedCount: files.length, quarantineDir: this.dir }
  }
}
