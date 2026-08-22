/**
 * JSONL timeout ledger — zero dependencies.
 *
 * One line per timeout (and nothing else): the plugin only records asks
 * whose downstream answerer chain went silent, so the file doubles as an
 * audit trail and as the future source for UI re-surfacing (#790/#646).
 * Writes are best-effort: a full disk or wrong permissions must never
 * affect the fail-closed decision itself.
 */

import { mkdir, appendFile } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'

/** Default ledger location: `~/.dsh/approval-timeout/ledger.jsonl`. */
export function defaultLedgerPath() {
  return path.join(os.homedir(), '.dsh', 'approval-timeout', 'ledger.jsonl')
}

export class ApprovalLedger {
  /**
   * @param {object} opts
   * @param {string} [opts.filePath] JSONL file path (default `~/.dsh/approval-timeout/ledger.jsonl`).
   * @param {{ warn(message: string): void } | undefined} [opts.logger] optional logger.
   */
  constructor({ filePath, logger } = {}) {
    this.filePath = filePath || defaultLedgerPath()
    this.logger = logger
    this.ready = mkdir(path.dirname(this.filePath), { recursive: true }).catch((error) => {
      this.warn(`ledger directory setup failed: ${error.message}`)
    })
  }

  warn(message) {
    if (this.logger && typeof this.logger.warn === 'function') {
      this.logger.warn(`[approval-timeout] ${message}`)
    }
  }

  /**
   * Append one record as a JSON line. Fire-and-forget: callers never await,
   * and failures degrade to a warning.
   *
   * @param {object} entry record fields (ts is added by this method).
   * @returns {Promise<void>} settles when the append finished or failed.
   */
  record(entry) {
    return (async () => {
      try {
        await this.ready
        const line = JSON.stringify({ ts: new Date().toISOString(), ...entry }) + '\n'
        await appendFile(this.filePath, line, 'utf8')
      } catch (error) {
        this.warn(`ledger write failed: ${error.message}`)
      }
    })()
  }
}
