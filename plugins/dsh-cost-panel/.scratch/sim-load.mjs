import { readFileSync } from 'node:fs'

const bundlePath = new URL('../lib/client.js', import.meta.url).pathname
const code = readFileSync(bundlePath, 'utf8')

// ---- browser stubs ----
const storageMap = new Map()
const fakeLocalStorage = {
  getItem: (k) => storageMap.get(k) ?? null,
  setItem: (k, v) => { storageMap.set(k, v) },
  removeItem: (k) => { storageMap.delete(k) },
}
const fakeElement = () => ({
  dataset: {}, className: '', textContent: '', style: {}, isConnected: true, value: '',
  append() {}, appendChild() {}, remove() {}, setAttribute() {}, getAttribute: () => null, removeAttribute() {},
  addEventListener() {}, removeEventListener() {}, focus() {},
})
globalThis.window = {
  localStorage: fakeLocalStorage,
  location: { origin: 'http://127.0.0.1:3080' },
  __ModuleLoader__: { load(spec) { captured = spec } },
}
globalThis.document = {
  getElementById: () => null,
  createElement: () => fakeElement(),
  createElementNS: () => fakeElement(),
  head: fakeElement(),
  body: fakeElement(),
  addEventListener() {}, removeEventListener() {},
  documentElement: fakeElement(),
  querySelector: () => null,
}
globalThis.MutationObserver = class { observe() {} disconnect() {} }
let captured = null

const react = {
  useEffect: (fn) => { fn() },
  useRef: (v) => ({ current: v }),
  useState: (v) => [v, () => {}],
  useSyncExternalStore: (sub, get) => get(),
  createElement: () => null,
  Fragment: null,
}
const stubRequire = (name) => {
  if (name === 'react') return react
  if (name === 'react/jsx-runtime') return { jsx: () => null, jsxs: () => null, Fragment: null }
  if (name === 'react-dom/client') return { createRoot: () => ({ render() {}, unmount() {} }) }
  if (name === '@deepseek-ai/dsh-client-ui-primitives') return {}
  throw new Error('unexpected require: ' + name)
}

await import(bundlePath)
const mod = captured.factory(stubRequire)

// ---- fake ctx factory ----
const makeCtx = (running) => {
  const conversation = { send: async () => {}, sendSession: async () => {} }
  const disposers = []
  const cancels = []
  const ctx = {
    effect(factory, label) { try { const d = factory(); if (typeof d === 'function') disposers.push(d) } catch (e) { throw new Error(`effect crashed (${label}): ${e.message}`) } },
    locale: { register: () => () => {}, bind: () => (key) => key, subscribe: () => () => {} },
    sessions: {
      current: 's1',
      binding: () => ({ session: { sessionId: 's1', getSnapshot: () => ({ running }), projections: { faceOf: () => ({ getSnapshot: () => ({ cost: 0.5 }) }) } } }),
      scope: (id) => ({ conversation: { cancel: async () => { cancels.push(id) } } }),
      scopeOf: () => 's1',
    },
    get(name) {
      if (name === 'conversation') return conversation
      if (name === 'modelDirectories') return { directoryFor: () => ({ store: { getSnapshot: () => ({ current: { provider: 'deepseek-official', model: 'deepseek-v4-flash' } }) } }) }
      if (name === 'remote.costMeter') return { getState: async () => ({ ok: true, value: { config: { exchangeRate: 7.2, symbol: '¥', decimals: 2, peakEnabled: true, peakWindows: [{ start: 1, end: 4 }, { start: 6, end: 10 }] } } }) }
      return undefined
    },
  }
  return { ctx, conversation, disposers, cancels }
}

const realNow = Date.now
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let failures = 0
const expect = (cond, msg) => { if (cond) console.log('ok:', msg); else { failures += 1; console.error('FAIL:', msg) } }

// ── scenario 1: off-peak pass + peak gate ──
Date.now = () => Date.UTC(2026, 7, 20, 4, 30) // off-peak
{
  const { ctx, conversation, disposers } = makeCtx(false)
  mod.apply(ctx)
  await conversation.sendSession({ sessionId: 's1' }, 'offpeak', [], 'queue')
  expect(true, 'off-peak send passed')

  Date.now = () => Date.UTC(2026, 7, 20, 2, 0) // peak
  let settled = false
  conversation.sendSession({ sessionId: 's1' }, 'peak', [], 'queue').then(() => { settled = true }, () => { settled = true })
  await sleep(100)
  expect(settled === false, 'peak send gated (dialog pending, no leak)')
  disposers.forEach((d) => d())
}

// ── scenario 2: budget exceeded at send time (not running) ──
Date.now = () => Date.UTC(2026, 7, 20, 5, 0) // off-peak
storageMap.set('dsh-cost-panel:peak-budget:v1', JSON.stringify({ enabled: true, records: { s1: { amount: 1, usdBaseline: 0, setAt: 1 } } }))
{
  const { ctx, conversation, disposers } = makeCtx(false)
  mod.apply(ctx)
  let settled = false
  conversation.sendSession({ sessionId: 's1' }, 'over budget', [], 'queue').then(() => { settled = true }, () => { settled = true })
  await sleep(100)
  expect(settled === false, 'over-budget send gated (continue dialog pending)')
  disposers.forEach((d) => d())
}

// ── scenario 3: monitor mid-run pops the dialog (send during dialog is canceled) ──
Date.now = () => Date.UTC(2026, 7, 20, 5, 0)
{
  const { ctx, conversation, disposers } = makeCtx(true) // running
  mod.apply(ctx)
  await sleep(250) // monitor tick + meter config roundtrip
  let rejected = false
  let resolved = false
  conversation.sendSession({ sessionId: 's1' }, 'while dialog open', [], 'queue')
    .then(() => { resolved = true }, (e) => { rejected = /canceled by the peak gate/.test(String(e)) })
  await sleep(100)
  expect(resolved === false && rejected === true, 'send during monitor dialog → canceled, not sent')
  disposers.forEach((d) => d())
}

Date.now = realNow
console.log(failures === 0 ? '\nALL SIMULATION SCENARIOS PASSED' : `\n${failures} FAILURES`)
process.exit(failures === 0 ? 0 : 1)
