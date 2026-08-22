/**
 * dsh-restart-scheduler — host half.
 *
 * 任意 Web 会话都可以通过侧边栏「Restart」入口预约重启 DSH：
 *   GET  /dsh-restart/status    — { state, scheduleAt, waitSince, busy, ... }
 *   POST /dsh-restart/schedule  — { seconds: 0..3600 }（0 = 立即，仍避让忙时会话）
 *   POST /dsh-restart/cancel    — 取消未触发的预约
 *
 * 到点时扫描 ctx.sessions.list() 的活会话：任一会话存在未闭合回合
 * （事件尾部 turn/start 之后没有 turn/end）即视为「还在工作」，重启自动
 * 等待其空闲；连续等待超过 maxWaitMs 后强制重启（防卡死会话永远阻塞）。
 *
 * 重启动作 = detached spawn 一段 sleep(graceSeconds) 后执行 restartScript
 * （restart5.sh：以 3080 端口为真相源清场并 relaunch），DSH 进程退出后
 * 子进程自动过继给 init，不受连坐影响。
 */
import { spawn } from 'node:child_process'

export const name = 'dsh-restart-scheduler'
export const inject = ['webServer', 'sessions']

const DEFAULTS = {
  restartScript: '/home/yuchen_wang/workspace/dsh-restart5.sh',
  graceSeconds: 5,
  maxWaitMs: 600000,
  maxSeconds: 3600,
}

export function apply(ctx, config) {
  const cfg = { ...DEFAULTS, ...(config ?? {}) }

  /** @type {{ at: number, waitSince: number | null } | null} */
  let schedule = null
  let state = 'idle' // idle | scheduled | waiting | restarting
  let lastError = null
  let lastBusy = 0

  function sessionBusy(session) {
    const events = session?.events
    if (!Array.isArray(events)) return false
    for (let i = events.length - 1; i >= 0; i--) {
      const t = events[i] && events[i].type
      if (t === 'turn/end') return false
      if (t === 'turn/start') return true
    }
    return false
  }

  function busyCount() {
    let n = 0
    for (const s of ctx.sessions.list()) {
      if (sessionBusy(s)) n++
    }
    return n
  }

  function fireRestart() {
    if (state === 'restarting') return
    state = 'restarting'
    schedule = null
    const script = String(cfg.restartScript ?? DEFAULTS.restartScript)
    const grace = Math.max(0, Number(cfg.graceSeconds ?? DEFAULTS.graceSeconds))
    const child = spawn('bash', ['-c', `sleep ${grace} && exec bash ${JSON.stringify(script)}`], {
      detached: true,
      stdio: 'ignore',
    })
    child.on('error', (err) => {
      lastError = String(err)
      state = 'idle'
    })
    child.unref()
  }

  function tick() {
    if (state === 'restarting' || schedule === null) return
    const now = Date.now()
    if (now < schedule.at) return
    const busy = busyCount()
    lastBusy = busy
    if (busy > 0) {
      state = 'waiting'
      if (schedule.waitSince === null) schedule.waitSince = now
      if (now - schedule.waitSince > Number(cfg.maxWaitMs ?? DEFAULTS.maxWaitMs)) {
        fireRestart()
      }
      return
    }
    fireRestart()
  }

  function status() {
    return {
      ok: true,
      state,
      scheduleAt: schedule ? schedule.at : null,
      waitSince: schedule ? schedule.waitSince : null,
      busy: lastBusy,
      graceSeconds: Number(cfg.graceSeconds ?? DEFAULTS.graceSeconds),
      maxWaitMs: Number(cfg.maxWaitMs ?? DEFAULTS.maxWaitMs),
      now: Date.now(),
      lastError,
    }
  }

  function readJsonBody(req) {
    return new Promise((resolve) => {
      const chunks = []
      let size = 0
      let done = false
      req.on('data', (c) => {
        if (done) return
        size += c.length
        if (size > 4096) { done = true; resolve(null); req.destroy(); return }
        chunks.push(c)
      })
      req.on('end', () => {
        if (done) return
        if (size === 0) { resolve({}); return }
        try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))) }
        catch { resolve(null) }
      })
      req.on('error', () => { if (!done) { done = true; resolve(null) } })
    })
  }

  function json(res, code, obj) {
    res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' })
    res.end(JSON.stringify(obj))
  }

  const timer = setInterval(tick, 1000)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/dsh-restart/status',
    handler: (_req, res) => { json(res, 200, status()) },
  }), 'restart-scheduler: status route')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/dsh-restart/schedule',
    handler: async (req, res) => {
      if (req.method !== 'POST') { json(res, 405, { ok: false }); return }
      if (state === 'restarting') { json(res, 409, { ok: false, error: 'restart-in-progress' }); return }
      const body = await readJsonBody(req)
      const seconds = Number(body?.seconds)
      if (!Number.isFinite(seconds)) { json(res, 400, { ok: false, error: 'seconds-required' }); return }
      const capped = Math.min(Math.max(seconds, 0), Number(cfg.maxSeconds ?? DEFAULTS.maxSeconds))
      schedule = { at: Date.now() + Math.round(capped * 1000), waitSince: null }
      state = 'scheduled'
      lastError = null
      lastBusy = busyCount()
      tick()
      json(res, 200, status())
    },
  }), 'restart-scheduler: schedule route')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/dsh-restart/cancel',
    handler: (req, res) => {
      if (req.method !== 'POST') { json(res, 405, { ok: false }); return }
      if (state === 'restarting') { json(res, 409, { ok: false, error: 'restart-in-progress' }); return }
      schedule = null
      state = 'idle'
      lastBusy = 0
      json(res, 200, status())
    },
  }), 'restart-scheduler: cancel route')

  return () => {
    clearInterval(timer)
  }
}
