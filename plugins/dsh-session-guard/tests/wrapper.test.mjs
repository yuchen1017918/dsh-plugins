import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { wrapPersistence, extractPathFromError } from '../src/wrapper.js'
import { QuarantineStore } from '../src/quarantine.js'

/** A minimal fake persistence with configurable failure behavior. */
function fakePersistence(behavior) {
  const calls = { list: 0, inspect: 0 }
  const fake = {
    list: async () => {
      calls.list += 1
      return behavior.list(calls.list)
    },
    listSnapshots: async () => [],
    load: async () => ({ meta: {}, events: [] }),
    inspect: async () => {
      calls.inspect += 1
      return behavior.inspect(calls.inspect)
    },
  }
  return { fake, calls }
}

test('list: sweep quarantines something, retry succeeds', async () => {
  const base = await mkdtemp(path.join(tmpdir(), 'dsh-session-guard-w-'))
  const root = path.join(base, 'sessions')
  const badFile = path.join(root, 'proj', 'bad', 'session.jsonl')
  const store = new QuarantineStore({ dir: path.join(base, 'quarantine') })
  let sweepRan = 0
  const { fake } = fakePersistence({
    list: (n) => {
      if (n === 1) throw new Error('corrupt session log: invalid header line in "' + badFile + '"')
      return [{ id: 'session-1' }]
    },
  })
  const sweepNow = async () => {
    sweepRan += 1
    // Simulate: the sweep finds and quarantines the bad file.
    await mkdir(path.dirname(badFile), { recursive: true })
    await writeFile(badFile, 'garbage', { flag: 'w' })
    return store.sweep(root)
  }
  wrapPersistence(fake, { store, sessionsRoot: root, sweepNow })
  const result = await fake.list()
  assert.deepEqual(result, [{ id: 'session-1' }])
  assert.equal(sweepRan, 1)
})

test('list: sweep finds nothing, original error rethrown', async () => {
  const base = await mkdtemp(path.join(tmpdir(), 'dsh-session-guard-w-'))
  const store = new QuarantineStore({ dir: path.join(base, 'quarantine') })
  const original = new Error('some unrelated backend failure')
  const { fake } = fakePersistence({ list: () => { throw original } })
  wrapPersistence(fake, { store, sessionsRoot: path.join(base, 'sessions'), sweepNow: async () => ({ quarantined: [] }) })
  await assert.rejects(fake.list(), (err) => err === original)
})

test('inspect: corruption names a path, artifact is quarantined, error rethrown', async () => {
  const base = await mkdtemp(path.join(tmpdir(), 'dsh-session-guard-w-'))
  const root = path.join(base, 'sessions')
  const badFile = path.join(root, 'proj', 'bad', 'session.jsonl')
  await (await import('node:fs/promises')).mkdir(path.dirname(badFile), { recursive: true })
  await writeFile(badFile, 'garbage')
  const store = new QuarantineStore({ dir: path.join(base, 'quarantine') })
  const corruption = new Error('corrupt session log: invalid header line in "' + badFile + '"')
  corruption.name = 'SessionPersistenceCorruptionError'
  const { fake } = fakePersistence({ inspect: () => { throw corruption } })
  wrapPersistence(fake, { store, sessionsRoot: root })
  await assert.rejects(fake.inspect('session-x'), (err) => err === corruption)
  await assert.rejects(stat(badFile))
  assert.equal((await store.list()).length, 1)
})

test('double wrapping the same instance is a no-op', async () => {
  const base = await mkdtemp(path.join(tmpdir(), 'dsh-session-guard-w-'))
  const store = new QuarantineStore({ dir: path.join(base, 'quarantine') })
  const { fake, calls } = fakePersistence({ list: () => { throw new Error('boom') } })
  wrapPersistence(fake, { store, sessionsRoot: base, sweepNow: async () => ({ quarantined: [] }) })
  wrapPersistence(fake, { store, sessionsRoot: base, sweepNow: async () => ({ quarantined: [] }) })
  await assert.rejects(fake.list())
  // Exactly one wrapper: the retry chain runs the original list exactly once.
  assert.equal(calls.list, 1)
})

test('extractPathFromError handles quoted and bare paths', () => {
  assert.equal(
    extractPathFromError(new Error('corrupt session log: invalid header line in "/a/b/session.jsonl.zstd"')),
    '/a/b/session.jsonl.zstd',
  )
  assert.equal(
    extractPathFromError(new Error('failed at /x/y/session.jsonl')),
    '/x/y/session.jsonl',
  )
  assert.equal(extractPathFromError(new Error('nothing here')), undefined)
  assert.equal(extractPathFromError(undefined), undefined)
})

test('wrapped load passes through successful calls untouched', async () => {
  const base = await mkdtemp(path.join(tmpdir(), 'dsh-session-guard-w-'))
  const store = new QuarantineStore({ dir: path.join(base, 'quarantine') })
  const { fake } = fakePersistence({ list: () => [], inspect: () => ({ meta: { id: 's' }, events: [] }) })
  fake.load = async () => ({ meta: { id: 's' }, events: [] })
  wrapPersistence(fake, { store, sessionsRoot: base })
  const loaded = await fake.load('s')
  assert.equal(loaded.meta.id, 's')
})
