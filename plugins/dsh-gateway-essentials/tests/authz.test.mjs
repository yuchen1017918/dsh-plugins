import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GatewayAuthz, coerceAllowSet } from '../src/authz.js'

const Q = {
  platform: 'qqbot',
  allowedUsers: ['10001', '10002'],
  groupAllowedChats: ['g-9', 'g-10'],
  groupAllowedUsers: ['10003'],
}

test('coerceAllowSet handles lists, csv strings, and junk', () => {
  assert.deepEqual([...coerceAllowSet(['a', ' b ', '']).values()].sort(), ['a', 'b'])
  assert.deepEqual([...coerceAllowSet('a, b,,c').values()].sort(), ['a', 'b', 'c'])
  assert.equal(coerceAllowSet(null).size, 0)
  assert.equal(coerceAllowSet(undefined).size, 0)
})

test('group chat allowlist authorizes without a user id', () => {
  const a = new GatewayAuthz({ platforms: { qqbot: Q } })
  const r = a.authorize({ platform: 'qqbot', chatType: 'group', chatId: 'g-9' })
  assert.equal(r.allowed, true)
  assert.equal(r.reason, 'group-chat-allowlist')
})

test('group chat not in allowlist and no user id denies', () => {
  const a = new GatewayAuthz({ platforms: { qqbot: Q } })
  const r = a.authorize({ platform: 'qqbot', chatType: 'group', chatId: 'g-other' })
  assert.equal(r.allowed, false)
  assert.equal(r.reason, 'no-user-id')
})

test('bot policy "all" admits bot traffic', () => {
  const a = new GatewayAuthz({ platforms: { qqbot: { allowBots: 'all' } } })
  const r = a.authorize({ platform: 'qqbot', isBot: true, userId: 'bot-1' })
  assert.equal(r.allowed, true)
  assert.equal(r.reason, 'platform-allow-bots')
})

test('bot policy "mentions" only admits mentioned bots', () => {
  const a = new GatewayAuthz({ platforms: { qqbot: { allowBots: 'mentions' } } })
  assert.equal(a.authorize({ platform: 'qqbot', isBot: true, userId: 'bot-1' }).allowed, false)
  assert.equal(a.authorize({ platform: 'qqbot', isBot: true, mentioned: true, userId: 'bot-1' }).allowed, true)
})

test('bot traffic without policy follows the human path', () => {
  const a = new GatewayAuthz({ platforms: { qqbot: Q } })
  const r = a.authorize({ platform: 'qqbot', isBot: true, userId: '10001' })
  assert.equal(r.allowed, true)
  assert.equal(r.reason, 'allowlist')
})

test('dm without user id denies even with allowlists configured', () => {
  const a = new GatewayAuthz({ platforms: { qqbot: Q } })
  const r = a.authorize({ platform: 'qqbot', chatType: 'dm' })
  assert.equal(r.allowed, false)
  assert.equal(r.reason, 'no-user-id')
})

test('platform allowAll wins', () => {
  const a = new GatewayAuthz({ platforms: { qqbot: { allowAll: true } } })
  assert.equal(a.authorize({ platform: 'qqbot', userId: 'anyone' }).allowed, true)
})

test('global allowAll wins across platforms', () => {
  const a = new GatewayAuthz({ allowAll: true })
  assert.equal(a.authorize({ platform: 'unknown-platform', userId: 'anyone' }).allowed, true)
})

test('platform user allowlist admits listed dm users', () => {
  const a = new GatewayAuthz({ platforms: { qqbot: Q } })
  assert.equal(a.authorize({ platform: 'qqbot', userId: '10001' }).allowed, true)
  assert.equal(a.authorize({ platform: 'qqbot', userId: '99999' }).allowed, false)
})

test('group scoped user allowlist admits listed senders in groups', () => {
  const a = new GatewayAuthz({ platforms: { qqbot: Q } })
  assert.equal(a.authorize({ platform: 'qqbot', chatType: 'group', chatId: 'g-1', userId: '10003' }).allowed, true)
  assert.equal(a.authorize({ platform: 'qqbot', chatType: 'group', chatId: 'g-1', userId: '10001' }).allowed, true)
  assert.equal(a.authorize({ platform: 'qqbot', chatType: 'group', chatId: 'g-1', userId: '99999' }).allowed, false)
})

test('global allowed users apply to every platform', () => {
  const a = new GatewayAuthz({ globalAllowedUsers: ['boss'] })
  assert.equal(a.authorize({ platform: 'telegram', userId: 'boss' }).allowed, true)
  assert.equal(a.authorize({ platform: 'telegram', userId: 'stranger' }).allowed, false)
})

test('@domain alias: bare name matches suffixed user id', () => {
  const a = new GatewayAuthz({ platforms: { telegram: { allowedUsers: ['alice'] } } })
  assert.equal(a.authorize({ platform: 'telegram', userId: 'alice@host' }).allowed, true)
  assert.equal(a.authorize({ platform: 'telegram', userId: 'bob@host' }).allowed, false)
})

test('wildcard "*" admits everyone with an id', () => {
  const a = new GatewayAuthz({ platforms: { qqbot: { allowedUsers: ['*'] } } })
  assert.equal(a.authorize({ platform: 'qqbot', userId: 'anyone' }).allowed, true)
  assert.equal(a.authorize({ platform: 'qqbot' }).allowed, false) // no id still denied
})

test('empty config is fail-closed for every platform', () => {
  const a = new GatewayAuthz({})
  const r = a.authorize({ platform: 'qqbot', userId: 'anyone' })
  assert.equal(r.allowed, false)
  assert.equal(r.reason, 'not-in-allowlist')
})

test('describe() renders the full policy table', () => {
  const a = new GatewayAuthz({ allowAll: false, platforms: { qqbot: Q } })
  const text = a.describe()
  assert.match(text, /qqbot: allowAll=false/)
  assert.match(text, /10001/)
})
