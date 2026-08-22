import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, readFile, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { zstdCompressSync } from 'node:zlib'
import { QuarantineStore } from '../src/quarantine.js'

const HEADER = JSON.stringify({ type: 'header', id: 'session-abc', version: 0 })

async function makeTree(root, { good = true, bad = true } = {}) {
  await mkdir(path.join(root, 'proj-a', 'session-1'), { recursive: true })
  await mkdir(path.join(root, 'proj-a', 'session-2'), { recursive: true })
  if (good) {
    await writeFile(
      path.join(root, 'proj-a', 'session-1', 'session.jsonl.zstd'),
      zstdCompressSync(Buffer.from(HEADER + '\n' + JSON.stringify({ seq: 1 }) + '\n')),
    )
  }
  if (bad) {
    await writeFile(path.join(root, 'proj-a', 'session-2', 'session.jsonl.zstd'), Buffer.from('total garbage'))
  }
}

test('sweep quarantines the bad artifact and keeps the good one', async () => {
  const base = await mkdtemp(path.join(tmpdir(), 'dsh-session-guard-q-'))
  const root = path.join(base, 'sessions')
  const qdir = path.join(base, 'quarantine')
  await makeTree(root)
  const store = new QuarantineStore({ dir: qdir })
  const result = await store.sweep(root)
  assert.equal(result.scanned, 2)
  assert.equal(result.quarantined.length, 1)
  assert.match(result.quarantined[0].source, /session-2/)
  await assert.rejects(stat(path.join(root, 'proj-a', 'session-2', 'session.jsonl.zstd')))
  await stat(path.join(root, 'proj-a', 'session-1', 'session.jsonl.zstd'))
})

test('sweep of a clean root quarantines nothing', async () => {
  const base = await mkdtemp(path.join(tmpdir(), 'dsh-session-guard-q-'))
  const root = path.join(base, 'sessions')
  await makeTree(root, { bad: false })
  const store = new QuarantineStore({ dir: path.join(base, 'quarantine') })
  const result = await store.sweep(root)
  assert.equal(result.quarantined.length, 0)
})

test('sweep of a missing root returns empty without throwing', async () => {
  const store = new QuarantineStore({ dir: path.join(await mkdtemp(path.join(tmpdir(), 'dsh-session-guard-q-')), 'q') })
  const result = await store.sweep('/nonexistent/sessions')
  assert.equal(result.scanned, 0)
  assert.equal(result.quarantined.length, 0)
})

test('ledger records quarantine actions', async () => {
  const base = await mkdtemp(path.join(tmpdir(), 'dsh-session-guard-q-'))
  const root = path.join(base, 'sessions')
  const qdir = path.join(base, 'quarantine')
  await makeTree(root)
  const store = new QuarantineStore({ dir: qdir })
  await store.sweep(root)
  const lines = (await readFile(path.join(qdir, 'ledger.jsonl'), 'utf8')).trimEnd().split('\n')
  assert.equal(lines.length, 1)
  const row = JSON.parse(lines[0])
  assert.equal(row.action, 'quarantine')
  assert.match(row.reason, /json/)
})

test('list/status reflect quarantine contents', async () => {
  const base = await mkdtemp(path.join(tmpdir(), 'dsh-session-guard-q-'))
  const root = path.join(base, 'sessions')
  const qdir = path.join(base, 'quarantine')
  await makeTree(root)
  const store = new QuarantineStore({ dir: qdir })
  await store.sweep(root)
  const files = await store.list()
  assert.equal(files.length, 1)
  const status = await store.status()
  assert.equal(status.quarantinedCount, 1)
})

test('restore moves the file back to its recorded source', async () => {
  const base = await mkdtemp(path.join(tmpdir(), 'dsh-session-guard-q-'))
  const root = path.join(base, 'sessions')
  const qdir = path.join(base, 'quarantine')
  await makeTree(root)
  const store = new QuarantineStore({ dir: qdir })
  const result = await store.sweep(root)
  const files = await store.list()
  assert.equal(files.length, 1)
  const restored = await store.restore(files[0].name)
  assert.equal(restored.restored, true)
  await stat(path.join(root, 'proj-a', 'session-2', 'session.jsonl.zstd'))
  assert.equal((await store.list()).length, 0)
})

test('purge deletes the quarantined file', async () => {
  const base = await mkdtemp(path.join(tmpdir(), 'dsh-session-guard-q-'))
  const root = path.join(base, 'sessions')
  const qdir = path.join(base, 'quarantine')
  await makeTree(root)
  const store = new QuarantineStore({ dir: qdir })
  await store.sweep(root)
  const files = await store.list()
  const purged = await store.purge(files[0].name)
  assert.equal(purged.purged, true)
  assert.equal((await store.list()).length, 0)
})

test('restore/purge reject path traversal names', async () => {
  const store = new QuarantineStore({ dir: path.join(await mkdtemp(path.join(tmpdir(), 'dsh-session-guard-q-')), 'q') })
  const bad = await store.restore('../../etc/passwd')
  assert.equal(bad.restored, false)
  const bad2 = await store.purge('../x')
  assert.equal(bad2.purged, false)
})

test('double quarantine of an already-moved file reports false without error', async () => {
  const base = await mkdtemp(path.join(tmpdir(), 'dsh-session-guard-q-'))
  const root = path.join(base, 'sessions')
  const store = new QuarantineStore({ dir: path.join(base, 'quarantine') })
  const moved = await store.quarantine('/nonexistent/session.jsonl', root, 'test')
  assert.equal(moved, false)
})
