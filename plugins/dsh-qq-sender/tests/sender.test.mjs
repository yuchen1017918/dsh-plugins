import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { QQSender } from '../src/sender.js'
import { DeliveryLedger } from '/home/yuchen_wang/workspace/dsh-gateway-essentials/src/ledger.js'
import { GatewayAuthz } from '/home/yuchen_wang/workspace/dsh-gateway-essentials/src/authz.js'

function silent() {
  return { debug() {}, info() {}, warn() {}, error() {} }
}

/** Mock SDK bot: records sends, programmable failures. */
function mockBot(behavior = {}) {
  const calls = []
  return {
    calls,
    sendMarkdown: async (target, content) => {
      calls.push({ target, content })
      if (behavior.fail) throw new Error(behavior.fail)
      return { id: 'msg-1' }
    },
    stop() {},
  }
}

function tmpDb(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qqsender-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return path.join(dir, 'ledger.db')
}

test('send delivers and records ledger state transitions', async (t) => {
  const dbPath = tmpDb(t)
  const ledger = new DeliveryLedger({ dbPath, logger: silent() })
  const bot = mockBot()
  const sender = new QQSender({ appId: 'x', appSecret: 'y', ledger, botOverride: bot, logger: silent() })

  const result = await sender.send('A7D1BA1EB3EA8C0B910C71F034EE36BE', 'hello')
  assert.equal(result.ok, true)
  assert.equal(result.messageId, 'msg-1')
  assert.deepEqual(bot.calls[0].target, { scope: 'c2c', targetId: 'A7D1BA1EB3EA8C0B910C71F034EE36BE' })
  const status = JSON.parse(ledger.status())
  assert.equal(status.counts.delivered, 1)
  assert.equal(status.recent[0].state, 'delivered')
  ledger.close()
})

test('platform failure is recorded as failed and returned cleanly', async (t) => {
  const dbPath = tmpDb(t)
  const ledger = new DeliveryLedger({ dbPath, logger: silent() })
  const sender = new QQSender({
    appId: 'x', appSecret: 'y', ledger,
    botOverride: mockBot({ fail: 'rate limited' }), logger: silent(),
  })
  const result = await sender.send('T', 'hello')
  assert.equal(result.ok, false)
  assert.match(result.error, /rate limited/)
  const status = JSON.parse(ledger.status())
  assert.equal(status.counts.failed, 1)
  ledger.close()
})

test('authz deny blocks the send and records a definitive failed', async (t) => {
  const dbPath = tmpDb(t)
  const ledger = new DeliveryLedger({ dbPath, logger: silent() })
  const authz = new GatewayAuthz({ platforms: { qqbot: { allowedUsers: ['OWNER'] } } })
  const bot = mockBot()
  const sender = new QQSender({ appId: 'x', appSecret: 'y', ledger, authz, botOverride: bot, logger: silent() })
  const result = await sender.send('STRANGER', 'hi')
  assert.equal(result.ok, false)
  assert.equal(result.denied, true)
  assert.equal(bot.calls.length, 0)
  const status = JSON.parse(ledger.status())
  assert.equal(status.counts.failed, 1)
  assert.match(status.recent[0].lastError, /denied/)
  ledger.close()
})

test("authz allows the owner alias against the configured defaultTarget", async (t) => {
  const authz = new GatewayAuthz({ platforms: { qqbot: { allowedUsers: ['A7D1BA1EB3EA8C0B910C71F034EE36BE'] } } })
  const bot = mockBot()
  const sender = new QQSender({
    appId: 'x', appSecret: 'y', authz,
    defaultTarget: 'A7D1BA1EB3EA8C0B910C71F034EE36BE',
    botOverride: bot, logger: silent(),
  })
  const result = await sender.send('owner', 'hi')
  assert.equal(result.ok, true)
  assert.equal(bot.calls[0].target.targetId, 'A7D1BA1EB3EA8C0B910C71F034EE36BE')
})

test('missing target fails cleanly without touching the platform', async (t) => {
  const bot = mockBot()
  const sender = new QQSender({ appId: 'x', appSecret: 'y', botOverride: bot, logger: silent() })
  const result = await sender.send('', 'hi')
  assert.equal(result.ok, false)
  assert.match(result.error, /no target/)
  assert.equal(bot.calls.length, 0)
})

test('redeliver adds the recovered marker for ambiguous rows', async (t) => {
  const bot = mockBot()
  const sender = new QQSender({ appId: 'x', appSecret: 'y', botOverride: bot, logger: silent() })
  const result = await sender.redeliver({
    platform: 'qqbot', chatId: 'T', content: 'orig', needsMarker: true, obligationId: 'o1',
  })
  assert.equal(result.ok, true)
  assert.match(bot.calls[0].content, /♻️/)
  assert.match(bot.calls[0].content, /orig/)
})

test('redeliver ignores non-qqbot rows', async (t) => {
  const bot = mockBot()
  const sender = new QQSender({ appId: 'x', appSecret: 'y', botOverride: bot, logger: silent() })
  const result = await sender.redeliver({ platform: 'telegram', chatId: 'T', content: 'x' })
  assert.equal(result.ok, false)
  assert.equal(bot.calls.length, 0)
})

test('ledger failure never blocks a send', async (t) => {
  const brokenLedger = {
    computeObligationId() { throw new Error('db down') },
    recordObligation() { throw new Error('db down') },
  }
  const bot = mockBot()
  const sender = new QQSender({ appId: 'x', appSecret: 'y', ledger: brokenLedger, botOverride: bot, logger: silent() })
  const result = await sender.send('T', 'still sent')
  assert.equal(result.ok, true)
  assert.equal(bot.calls.length, 1)
})
