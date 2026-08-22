import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { DeliveryLedger, RECOVERED_MARKER } from '../src/ledger.js'

function tmpDb(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gwledger-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return path.join(dir, 'ledger.db')
}

function silentLogger() {
  return { debug() {}, info() {}, warn() {}, error() {} }
}

/** Forge a dead-owner row directly in the shared file (pid can never be alive). */
function forgeDeadRow(dbPath, row) {
  const db = new DatabaseSync(dbPath)
  db.exec(
    `CREATE TABLE IF NOT EXISTS delivery_obligations (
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
       last_error       TEXT)`,
  )
  db.prepare(
    `INSERT INTO delivery_obligations
       (obligation_id, session_key, platform, chat_id, thread_id, content,
        state, attempts, created_at, updated_at, owner_pid, owner_started_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    row.id, row.sessionKey || 'qqbot:u1', row.platform || 'qqbot', row.chatId || 'c1',
    null, row.content || 'hello', row.state || 'pending', row.attempts || 0,
    row.createdAt ?? Date.now() / 1000, Date.now() / 1000, row.pid ?? 2147483000, row.startedAt !== undefined ? row.startedAt : 1,
  )
  db.close()
}

test('state machine: pending -> attempting -> delivered', (t) => {
  const dbPath = tmpDb(t)
  const ledger = new DeliveryLedger({ dbPath, logger: silentLogger() })
  const id = ledger.computeObligationId('qqbot:u1', 'm1', 'hello')
  assert.equal(ledger.recordObligation({ obligationId: id, sessionKey: 'qqbot:u1', platform: 'qqbot', chatId: 'c1', content: 'hello' }), true)
  assert.match(ledger.status(), /pending/)
  assert.equal(ledger.markAttempting(id), true)
  assert.match(ledger.status(), /attempting/)
  assert.equal(ledger.markDelivered(id), true)
  const status = ledger.status()
  assert.match(status, /delivered/)
  assert.doesNotMatch(status, /attempting/)
  ledger.close()
})

test('obligation id is deterministic and content-sensitive', () => {
  const a = DeliveryLedger.prototype.computeObligationId.call({}, 's', 'm', 'same')
  const b = DeliveryLedger.prototype.computeObligationId.call({}, 's', 'm', 'same')
  const c = DeliveryLedger.prototype.computeObligationId.call({}, 's', 'm', 'other')
  assert.equal(a, b)
  assert.notEqual(a, c)
  assert.equal(a.length, 24)
})

test('sweep claims a dead-owner pending row without marker', (t) => {
  const dbPath = tmpDb(t)
  forgeDeadRow(dbPath, { id: 'o1', state: 'pending' })
  const ledger = new DeliveryLedger({ dbPath, logger: silentLogger() })
  const claimed = ledger.sweepRecoverable()
  assert.equal(claimed.length, 1)
  assert.equal(claimed[0].obligationId, 'o1')
  assert.equal(claimed[0].needsMarker, false)
  assert.equal(claimed[0].attempts, 1)
  ledger.close()
})

test('sweep marks attempting/failed rows as ambiguous (needsMarker)', (t) => {
  const dbPath = tmpDb(t)
  forgeDeadRow(dbPath, { id: 'o1', state: 'attempting' })
  forgeDeadRow(dbPath, { id: 'o2', state: 'failed' })
  const ledger = new DeliveryLedger({ dbPath, logger: silentLogger() })
  const claimed = ledger.sweepRecoverable()
  assert.equal(claimed.length, 2)
  for (const row of claimed) assert.equal(row.needsMarker, true)
  ledger.close()
})

test('live owner rows are left untouched', (t) => {
  const dbPath = tmpDb(t)
  forgeDeadRow(dbPath, { id: 'o1', pid: process.pid, startedAt: null, state: 'pending' })
  const ledger = new DeliveryLedger({ dbPath, logger: silentLogger() })
  assert.equal(ledger.sweepRecoverable().length, 0)
  ledger.close()
})

test('attempts cap transitions the row to abandoned', (t) => {
  const dbPath = tmpDb(t)
  forgeDeadRow(dbPath, { id: 'o1', state: 'failed', attempts: 3 })
  const ledger = new DeliveryLedger({ dbPath, logger: silentLogger() })
  assert.equal(ledger.sweepRecoverable().length, 0)
  const status = ledger.status()
  assert.match(status, /abandoned/)
  ledger.close()
})

test('stale rows transition to abandoned', (t) => {
  const dbPath = tmpDb(t)
  forgeDeadRow(dbPath, { id: 'o1', state: 'pending', createdAt: Date.now() / 1000 - 2 * 86400 })
  const ledger = new DeliveryLedger({ dbPath, logger: silentLogger() })
  assert.equal(ledger.sweepRecoverable().length, 0)
  assert.match(ledger.status(), /abandoned/)
  ledger.close()
})

test('deliverablePlatforms filter skips undeliverable platforms', (t) => {
  const dbPath = tmpDb(t)
  forgeDeadRow(dbPath, { id: 'o1', platform: 'telegram', state: 'pending' })
  forgeDeadRow(dbPath, { id: 'o2', platform: 'qqbot', state: 'pending' })
  const ledger = new DeliveryLedger({ dbPath, logger: silentLogger() })
  const claimed = ledger.sweepRecoverable({ deliverablePlatforms: ['qqbot'] })
  assert.equal(claimed.length, 1)
  assert.equal(claimed[0].platform, 'qqbot')
  ledger.close()
})

test('empty deliverablePlatforms set claims nothing', (t) => {
  const dbPath = tmpDb(t)
  forgeDeadRow(dbPath, { id: 'o1', state: 'pending' })
  const ledger = new DeliveryLedger({ dbPath, logger: silentLogger() })
  assert.equal(ledger.sweepRecoverable({ deliverablePlatforms: [] }).length, 0)
  ledger.close()
})

test('two sweepers cannot double-claim the same row', (t) => {
  const dbPath = tmpDb(t)
  forgeDeadRow(dbPath, { id: 'o1', state: 'pending' })
  const first = new DeliveryLedger({ dbPath, logger: silentLogger() })
  const second = new DeliveryLedger({ dbPath, logger: silentLogger() })
  assert.equal(first.sweepRecoverable().length, 1)
  // The row now belongs to THIS process (alive), so the second sweep finds nothing.
  assert.equal(second.sweepRecoverable().length, 0)
  first.close()
  second.close()
})

test('recovered marker text is exported and honest', () => {
  assert.match(RECOVERED_MARKER, /duplicate/)
  assert.ok(RECOVERED_MARKER.startsWith('♻️'))
})

test('ledger failures never throw: missing db directory on status()', (t) => {
  const dbPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gwledger-')), 'sub', 'ledger.db')
  t.after(() => fs.rmSync(path.dirname(path.dirname(dbPath)), { recursive: true, force: true }))
  // No parent dirs: constructor does not touch the file; status must not throw.
  const ledger = new DeliveryLedger({ dbPath, logger: silentLogger() })
  const out = JSON.parse(ledger.status())
  assert.ok(out.counts)
  ledger.close()
})
