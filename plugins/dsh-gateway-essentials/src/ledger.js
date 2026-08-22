/**
 * Durable delivery-obligation ledger, distilled from Hermes' gateway
 * (gateway/delivery_ledger.py, MIT, Nous Research).
 *
 * A final agent response that was generated but not yet confirmed-delivered
 * to a messaging platform is the one artifact a gateway can lose without a
 * trace: tokens are burned, the text exists only in memory, and a crash
 * between "reply ready" and "platform ACK" drops it silently.
 *
 * This module records a small durable row per outbound final response and
 * moves it through a state machine around the send:
 *
 *   recordObligation()  state='pending'    before any send attempt
 *   markAttempting()    state='attempting' immediately before the await
 *   markDelivered()     state='delivered'  only on a confirmed platform ACK
 *   markFailed()        state='failed'     on a definitive rejection
 *
 * On startup, sweepRecoverable() claims rows whose owning process is dead
 * and returns them for redelivery. Crash semantics are explicit:
 *
 * - pending      the send never started: redeliver plainly, no duplicate risk
 * - attempting   crashed mid-send: the platform MAY already have the message;
 *                redelivered WITH a visible recovered-reply marker so the
 *                contract is honest at-least-once, never a silent duplicate
 * - failed       definitively rejected once; restart is a natural retry
 *                boundary. Also carries the marker
 * - delivered    nothing to do; retention prunes
 *
 * Poison rows cannot spin: attempts are capped, stale rows expire, and both
 * transition to 'abandoned' (kept briefly for inspection, then pruned).
 *
 * Everything is best-effort by design: ledger failures never block or delay
 * an actual send. Every public method catches its own errors, logs, and
 * returns a safe value.
 *
 * The class is plain Node (node:sqlite, Node >= 22.19) and runs standalone,
 * so it can be unit-tested without a dsh runtime.
 *
 * @module dsh-gateway-essentials/ledger
 */

import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'

/** Visible prefix for redeliveries that might duplicate an already-received message. */
export const RECOVERED_MARKER =
  '♻️ Recovered reply — the host restarted during delivery, so this may be a duplicate:\n\n'

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS delivery_obligations (
    obligation_id    TEXT PRIMARY KEY,
    session_key      TEXT NOT NULL,
    platform         TEXT NOT NULL,
    chat_id          TEXT NOT NULL,
    thread_id        TEXT,
    content          TEXT NOT NULL,
    state            TEXT NOT NULL,
    attempts         INTEGER NOT NULL DEFAULT 0,
    created_at       REAL NOT NULL,
    updated_at       REAL NOT NULL,
    owner_pid        INTEGER,
    owner_started_at INTEGER,
    last_error       TEXT
  )`

/** state values that sweepRecoverable considers for redelivery */
const RECOVERABLE_STATES = ['pending', 'attempting', 'failed']

/**
 * Linux /proc/<pid>/stat field 22: process start time in clock ticks since
 * boot. Together with the pid this disambiguates pid reuse after a crash.
 * Returns null when /proc is unavailable or the process is gone.
 */
function getProcessStartTime(pid) {
  if (process.platform !== 'linux') return null
  let stat
  try {
    stat = fs.readFileSync(`/proc/${pid}/stat`, 'utf8')
  } catch (err) {
    if (err && err.code === 'ENOENT') return null // process does not exist
    return undefined // exists but unreadable (e.g. EPERM); caller probes liveness
  }
  // comm (field 2) may contain spaces and parentheses; split after the last ')'
  const after = stat.slice(stat.lastIndexOf(')') + 2).split(' ')
  // after[0] is field 3 (state); starttime is field 22 -> after[19]
  const ticks = Number.parseInt(after[19], 10)
  return Number.isNaN(ticks) ? null : ticks
}

/**
 * Cross-platform pid-existence probe. Node's process.kill(pid, 0) is a pure
 * existence check on every platform (unlike Python's os.kill on Windows,
 * which maps sig=0 to GenerateConsoleCtrlEvent).
 */
function pidExists(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch (err) {
    return err && err.code === 'EPERM'
  }
}

/** True when the recorded owning process still exists (pid + start time). */
function ownerAlive(pid, startedAt) {
  if (!pid) return false
  const current = getProcessStartTime(pid)
  if (current === null) return false // /proc says no such process
  if (current === undefined) return pidExists(pid) // unreadable but maybe extant
  if (startedAt === null || startedAt === undefined) return true // no stamp to compare
  return current === startedAt
}

/**
 * Durable delivery ledger on a single SQLite file (WAL, busy timeout 10s).
 * All operations are synchronous and best-effort: internal errors are
 * logged, never thrown to callers.
 */
export class DeliveryLedger {
  /**
   * @param {object} opts
   * @param {string} [opts.dbPath] SQLite file path (default: $DSH_HOME/gateway-essentials/ledger.db)
   * @param {number} [opts.maxAttempts=3] redelivery budget per obligation
   * @param {number} [opts.staleAfterSeconds=86400] abandon rows older than this
   * @param {number} [opts.retentionSeconds=604800] prune delivered/abandoned after this
   * @param {number} [opts.maxRows=500] hard row cap, oldest pruned first
   * @param {object} [opts.logger=console] logger with debug/info/warn/error
   */
  constructor(opts = {}) {
    this.dbPath = opts.dbPath || path.join(process.env.DSH_HOME || path.join(process.env.HOME || '.', '.dsh'), 'gateway-essentials', 'ledger.db')
    this.maxAttempts = Number.isInteger(opts.maxAttempts) ? opts.maxAttempts : 3
    this.staleAfterSeconds = Number.isFinite(opts.staleAfterSeconds) ? opts.staleAfterSeconds : 24 * 60 * 60
    this.retentionSeconds = Number.isFinite(opts.retentionSeconds) ? opts.retentionSeconds : 7 * 24 * 60 * 60
    this.maxRows = Number.isInteger(opts.maxRows) ? opts.maxRows : 500
    this.logger = opts.logger || console
    this._db = null
    this._openError = null
  }

  /** Open (or reopen after close) the database; failures are recorded, not thrown. */
  _open() {
    if (this._db) return this._db
    try {
      fs.mkdirSync(path.dirname(this.dbPath), { recursive: true })
      const db = new DatabaseSync(this.dbPath, { timeout: 10000 })
      db.exec('PRAGMA journal_mode = WAL')
      db.exec(SCHEMA)
      try {
        fs.chmodSync(this.dbPath, 0o600)
      } catch {
        /* chmod is best-effort (no-op on some Windows filesystems) */
      }
      this._db = db
      this._openError = null
      return db
    } catch (err) {
      this._openError = String(err && err.message ? err.message : err)
      this._log('error', `delivery ledger open failed: ${this._openError}`)
      return null
    }
  }

  _log(level, message) {
    try {
      const fn = this.logger[level]
      if (typeof fn === 'function') fn(`[gateway-ledger] ${message}`)
    } catch {
      /* logging must never break a send */
    }
  }

  /**
   * Run fn(connection) inside a BEGIN IMMEDIATE transaction. Always closes
   * nothing (connection is shared); rollback on throw. Returns null when the
   * database is unavailable so callers never see ledger failures.
   */
  _withTransaction(fn) {
    const db = this._open()
    if (!db) return null
    try {
      db.exec('BEGIN IMMEDIATE')
      const result = fn(db)
      db.exec('COMMIT')
      return result
    } catch (err) {
      try {
        db.exec('ROLLBACK')
      } catch {
        /* rollback failure leaves the connection unusable; drop and close it */
        try {
          db.close()
        } catch {
          /* close is best-effort */
        }
        this._db = null
      }
      this._log('warn', `ledger transaction failed: ${err && err.message ? err.message : err}`)
      return null
    }
  }

  /** Stable id: same turn + same content re-records idempotently. */
  computeObligationId(sessionKey, messageRef, content) {
    const payload = `${sessionKey}|${messageRef}|${content}`
    return createHash('sha256').update(payload, 'utf8').digest('hex').slice(0, 24)
  }

  /**
   * Record a final response as owed to the platform (state='pending').
   * INSERT OR REPLACE makes re-records idempotent.
   */
  recordObligation({ obligationId, sessionKey, platform, chatId, threadId = null, content }) {
    const stamp = this._ownerStamp()
    const ok = this._withTransaction((db) => {
      db.prepare(
        `INSERT OR REPLACE INTO delivery_obligations
           (obligation_id, session_key, platform, chat_id, thread_id, content,
            state, attempts, created_at, updated_at, owner_pid, owner_started_at)
         VALUES (?, ?, ?, ?, ?, ?, 'pending', 0, ?, ?, ?, ?)`,
      ).run(
        obligationId, sessionKey, platform, String(chatId),
        threadId === null || threadId === undefined ? null : String(threadId),
        content, Date.now() / 1000, Date.now() / 1000, stamp.pid, stamp.startedAt,
      )
      return true
    })
    this.prune()
    return ok
  }

  markAttempting(obligationId) {
    return this._updateState(obligationId, 'attempting')
  }

  markDelivered(obligationId) {
    return this._updateState(obligationId, 'delivered')
  }

  markFailed(obligationId, error = '') {
    return this._updateState(obligationId, 'failed', error)
  }

  _updateState(obligationId, state, error = '') {
    return this._withTransaction((db) => {
      db.prepare(
        `UPDATE delivery_obligations SET state=?, updated_at=?, last_error=? WHERE obligation_id=?`,
      ).run(state, Date.now() / 1000, error ? String(error).slice(0, 500) : null, obligationId)
      return true
    })
  }

  /**
   * Claim undelivered rows owned by dead processes and return them for
   * redelivery. The claim re-stamps the owner to THIS process and increments
   * attempts, guarded on the previous owner stamp, so a racing sweeper cannot
   * double-claim. Rows over the attempts cap or older than the stale cutoff
   * transition to 'abandoned' instead.
   *
   * @param {object} [opts]
   * @param {Set<string>|string[]|null} [opts.deliverablePlatforms] restrict
   *   claiming to platforms the caller can actually send on this boot;
   *   null claims all, an empty set claims none
   * @param {number} [opts.now=Date.now()/1000]
   * @returns {Array<object>} claimed rows: {obligationId, sessionKey, platform,
   *   chatId, threadId, content, needsMarker, attempts}
   */
  sweepRecoverable(opts = {}) {
    const now = opts.now ?? Date.now() / 1000
    const deliverable = opts.deliverablePlatforms === null || opts.deliverablePlatforms === undefined
      ? null
      : new Set(Array.isArray(opts.deliverablePlatforms) ? opts.deliverablePlatforms : opts.deliverablePlatforms)
    const stamp = this._ownerStamp()
    const claimed = []
    const stateList = RECOVERABLE_STATES.map(() => '?').join(',')
    this._withTransaction((db) => {
      const rows = db.prepare(
        `SELECT obligation_id, session_key, platform, chat_id, thread_id, content,
                state, attempts, created_at, owner_pid, owner_started_at
         FROM delivery_obligations WHERE state IN (${stateList})`,
      ).all(...RECOVERABLE_STATES)
      for (const r of rows) {
        if (ownerAlive(r.owner_pid, r.owner_started_at)) continue // a live host still owns it
        if (r.attempts >= this.maxAttempts || (now - r.created_at) > this.staleAfterSeconds) {
          db.prepare(`UPDATE delivery_obligations SET state='abandoned', updated_at=? WHERE obligation_id=?`)
            .run(now, r.obligation_id)
          continue
        }
        if (deliverable !== null && !deliverable.has(r.platform)) {
          // No adapter for this platform this boot; claiming would spend an
          // attempt on a no-op send. Leave it for a later boot.
          continue
        }
        const res = db.prepare(
          `UPDATE delivery_obligations
           SET owner_pid=?, owner_started_at=?, attempts=attempts+1, updated_at=?
           WHERE obligation_id=? AND (owner_pid IS ? OR owner_pid=?)`,
        ).run(stamp.pid, stamp.startedAt, now, r.obligation_id, r.owner_pid, r.owner_pid)
        if (res.changes > 0) {
          claimed.push({
            obligationId: r.obligation_id,
            sessionKey: r.session_key,
            platform: r.platform,
            chatId: r.chat_id,
            threadId: r.thread_id,
            content: r.content,
            needsMarker: r.state !== 'pending',
            attempts: r.attempts + 1,
          })
        }
      }
      this._pruneLocked(db, now)
    })
    return claimed
  }

  /** Prune inside an already-open transaction (called from sweep). */
  _pruneLocked(db, now) {
    const cutoff = now - this.retentionSeconds
    db.prepare(`DELETE FROM delivery_obligations WHERE state IN ('delivered','abandoned') AND updated_at < ?`).run(cutoff)
    const total = db.prepare(`SELECT COUNT(*) AS n FROM delivery_obligations`).get().n
    const excess = Math.max(0, total - this.maxRows)
    if (excess > 0) {
      db.prepare(
        `DELETE FROM delivery_obligations WHERE obligation_id IN (
           SELECT obligation_id FROM delivery_obligations
           ORDER BY CASE state WHEN 'delivered' THEN 0 WHEN 'abandoned' THEN 1 ELSE 2 END,
                    updated_at ASC LIMIT ?)`,
      ).run(excess)
    }
  }

  /** Best-effort prune for callers that never sweep (bounded retention). */
  prune() {
    return this._withTransaction((db) => {
      this._pruneLocked(db, Date.now() / 1000)
      return true
    })
  }

  _ownerStamp() {
    const pid = process.pid
    const startedAt = getProcessStartTime(pid)
    return { pid, startedAt: startedAt === undefined ? null : startedAt }
  }

  /**
   * Human-readable status dump: counts by state and the most recent rows.
   * @returns {string} JSON text (never throws).
   */
  statusObject(limit = 20) {
    try {
      const out = { counts: {}, recent: [], openError: this._openError || '' }
      const result = this._withTransaction((db) => {
        for (const r of db.prepare(`SELECT state, COUNT(*) AS n FROM delivery_obligations GROUP BY state`).all()) {
          out.counts[r.state] = r.n
        }
        for (const r of db.prepare(
          `SELECT obligation_id, session_key, platform, state, attempts, created_at, updated_at, last_error
           FROM delivery_obligations ORDER BY updated_at DESC LIMIT ?`,
        ).all(Number.isInteger(limit) ? limit : 20)) {
          out.recent.push({
            id: r.obligation_id, session: r.session_key, platform: r.platform,
            state: r.state, attempts: r.attempts, createdAt: r.created_at,
            updatedAt: r.updated_at, lastError: r.last_error,
          })
        }
        return out
      })
      return result || out
    } catch (err) {
      return { counts: {}, recent: [], openError: String(err && err.message ? err.message : err) }
    }
  }

  /**
   * Human-readable status dump (JSON text, never throws).
   * @returns {string} JSON text.
   */
  status(limit = 20) {
    return JSON.stringify(this.statusObject(limit), null, 2)
  }

  /** Close the database. Idempotent; safe to call from dispose handlers. */
  close() {
    try {
      if (this._db) {
        this._db.close()
        this._db = null
      }
    } catch {
      this._db = null
    }
  }
}
