import test from 'node:test'
import assert from 'node:assert/strict'
import { createAnswerer } from '../src/answerer.js'

/** Build a fresh answerer with a tiny watchdog and a recording ledger. */
function setup({ timeoutMs = 1000 } = {}) {
  const records = []
  const ledger = { record: (entry) => records.push(entry) }
  const warnings = []
  const logger = { warn: (message) => warnings.push(message) }
  const answer = createAnswerer({ timeoutMs, logger, ledger })
  return { answer, records, warnings }
}

test('passthrough: downstream outcome wins before the watchdog', async () => {
  const { answer, records } = setup()
  const result = await answer({ toolName: 'bash' }, () => Promise.resolve('allowed-once'))
  assert.equal(result, 'allowed-once')
  assert.equal(records.length, 0)
})

test('timeout: hung downstream chain fails closed as unavailable', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { answer, records, warnings } = setup({ timeoutMs: 5000 })
  const pending = answer(
    { toolName: 'bash', callId: 'call-1', reason: 'escalate to workspace-write', agent: { session: { id: 'ses-1' } } },
    () => new Promise(() => {}), // never settles
  )
  await t.mock.timers.tick(5000)
  assert.equal(await pending, 'unavailable')
  assert.equal(records.length, 1)
  assert.equal(records[0].outcome, 'unavailable')
  assert.equal(records[0].reason, 'approval-answerer-timeout')
  assert.equal(records[0].toolName, 'bash')
  assert.equal(records[0].callId, 'call-1')
  assert.equal(records[0].sessionId, 'ses-1')
  assert.equal(records[0].timeoutMs, 5000)
  assert.equal(warnings.length, 1)
})

test('abort: an aborted ask settles cancelled and frees the watchdog', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { answer, records } = setup({ timeoutMs: 5000 })
  const controller = new AbortController()
  const pending = answer(
    { toolName: 'bash', signal: controller.signal },
    () => new Promise(() => {}),
  )
  await t.mock.timers.tick(10)
  controller.abort()
  assert.equal(await pending, 'cancelled')
  assert.equal(records.length, 0)
  // A late abort must not fire the watchdog afterwards.
  await t.mock.timers.tick(6000)
  assert.equal(records.length, 0)
})

test('throwing downstream chain fails closed as unavailable', async () => {
  const { answer, records } = setup()
  const result = await answer({ toolName: 'bash' }, () => {
    throw new Error('boom')
  })
  assert.equal(result, 'unavailable')
  assert.equal(records.length, 0)
})

test('rejecting downstream chain fails closed as unavailable', async () => {
  const { answer, records } = setup()
  const result = await answer({ toolName: 'bash' }, () => Promise.reject(new Error('boom')))
  assert.equal(result, 'unavailable')
  assert.equal(records.length, 0)
})

test('late downstream answer is discarded after a timeout decision', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { answer, records } = setup({ timeoutMs: 5000 })
  let releaseLate
  const late = new Promise((resolve) => {
    releaseLate = resolve
  })
  const pending = answer({ toolName: 'bash' }, () => late)
  await t.mock.timers.tick(5000)
  assert.equal(await pending, 'unavailable')
  releaseLate('allowed-once')
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(records.length, 1)
})

test('already-aborted signal answers synchronously without arming the watchdog', async () => {
  const { answer, records } = setup()
  const controller = new AbortController()
  controller.abort()
  const result = await answer({ toolName: 'bash', signal: controller.signal }, () => Promise.resolve('allowed-once'))
  assert.equal(result, 'cancelled')
  assert.equal(records.length, 0)
})

test('malformed request tolerates missing fields', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { answer, records } = setup({ timeoutMs: 100 })
  const pending = answer(undefined, () => new Promise(() => {}))
  await t.mock.timers.tick(100)
  assert.equal(await pending, 'unavailable')
  assert.equal(records[0].toolName, '(unknown)')
})
