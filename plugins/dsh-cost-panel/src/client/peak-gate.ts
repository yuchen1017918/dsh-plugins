/** Peak-time send gate + per-session budget enforcement.
 *
 *  Mechanics (all verified against the harness client source):
 *  - The composer's ordinary send path funnels through
 *    `ctx.get('conversation').sendSession(...)` (ui-conversation InputHub.sink),
 *    so replacing that method (and `send`) on the live cordis Service instance
 *    intercepts Enter/button sends, image sends and busy-state steers alike.
 *    A rejected gate silently restores the draft (hub.sink catch) — the user's
 *    「否」 cancels the send without losing the message.
 *  - The cordis Service tracker resolves methods off the instance per call, so
 *    own-property replacements survive `ctx.conversation.*` proxy access.
 *  - Live session cost comes from the dsh-cost-meter `costUsage` session
 *    projection (`session.projections.faceOf('costUsage')`, USD, push-updated
 *    during turns); peak windows / exchange rate come from its getState config
 *    with an official-fallback when the service is unreachable (fail-open:
 *    data failures never block sends).
 *  - The conversation service may mount after this plugin (apply order), so the
 *    wrapper polls and re-wraps when a new instance appears (HMR-safe); the
 *    disposer restores the original methods.
 *  - A 1.5s monitor tick checks the running current session: budget exceeded
 *    mid-turn pops 「是否继续对话」 — 否 cancels the in-flight turn through
 *    `scope.conversation.cancel()`, 是 asks for a fresh budget and continues.
 */

import type { ClientContext } from './contracts.js'
import {
  DEFAULT_EXCHANGE_RATE,
  FALLBACK_PEAK_WINDOWS,
  PeakBudgetStore,
  beijingWindowLabel,
  isPeakNowUTC,
  spentDisplay,
  type PeakBudgetRecord,
  type PeakWindow,
} from './peak-budget.js'
import type { DialogParams, PeakDialogController } from './peak-dialog.js'

export class PeakGateCanceled extends Error {
  constructor() {
    super('dsh-cost-panel: send canceled by the peak gate')
    this.name = 'PeakGateCanceled'
  }
}

interface MeterConfig {
  readonly rate: number
  readonly symbol: string
  readonly decimals: number
  readonly peakEnabled: boolean
  readonly windows: readonly PeakWindow[]
}

interface ConversationFace {
  send(text: string): Promise<void>
  sendSession(
    session: { sessionId?: string },
    text: string,
    imageIds: unknown,
    mode: unknown,
  ): Promise<void>
}

interface ModelDirectoryFace {
  directoryFor?(sessionId: string): {
    store: { getSnapshot(): { current?: { provider?: string; model?: string } } }
  }
}

interface MeterRemote {
  getState(): Promise<{
    ok?: boolean
    value?: { config?: { exchangeRate?: unknown; symbol?: unknown; decimals?: unknown; peakEnabled?: unknown; peakWindows?: unknown } }
  } | null>
}

interface CostUsageView {
  readonly cost?: number
}

interface SessionBindingFace {
  session?: {
    sessionId?: string
    getSnapshot?(): { running?: boolean }
    projections?: {
      faceOf?(key: string): { getSnapshot(): unknown }
    }
  }
}

const COST_USAGE_KEY = 'costUsage'
const MONITOR_INTERVAL_MS = 1500
const CONFIG_TTL_MS = 60_000

const FALLBACK_CONFIG: MeterConfig = {
  rate: DEFAULT_EXCHANGE_RATE,
  symbol: '¥',
  decimals: 2,
  peakEnabled: true,
  windows: FALLBACK_PEAK_WINDOWS,
}

const EPSILON = 1e-9

/** Engine factory kept thin so the plugin entry stays readable. */
export function createPeakGate(options: {
  readonly ctx: ClientContext
  readonly store: PeakBudgetStore
  readonly dialog: PeakDialogController
  readonly log?: (message: string) => void
}): { start(): () => void } {
  const engine = new PeakGateEngine(options)
  return { start: () => engine.start() }
}

class PeakGateEngine {
  private readonly ctx: ClientContext
  private readonly store: PeakBudgetStore
  private readonly dialog: PeakDialogController
  private readonly log: (message: string) => void
  private timer: ReturnType<typeof setInterval> | undefined
  private wrapped: ConversationFace | undefined
  private originals: { send: ConversationFace['send']; sendSession: ConversationFace['sendSession'] } | undefined
  private configCache: { at: number; config: MeterConfig } | undefined
  private configInFlight: Promise<MeterConfig> | undefined
  private readonly prompting = new Set<string>()
  private disposed = false

  constructor(options: {
    readonly ctx: ClientContext
    readonly store: PeakBudgetStore
    readonly dialog: PeakDialogController
    readonly log?: (message: string) => void
  }) {
    this.ctx = options.ctx
    this.store = options.store
    this.dialog = options.dialog
    this.log = options.log ?? (() => {})
  }

  /** Install the wrapper + monitor. Returns the disposer restoring originals. */
  start(): () => void {
    this.poll()
    this.timer = setInterval(() => { this.poll() }, MONITOR_INTERVAL_MS)
    return () => {
      this.disposed = true
      if (this.timer !== undefined) clearInterval(this.timer)
      this.timer = undefined
      this.unwrap()
    }
  }

  private poll(): void {
    if (this.disposed) return
    this.wrapConversation()
    this.monitor()
  }

  // ── conversation wrapping ─────────────────────────────────────────────────

  private wrapConversation(): void {
    const service = this.safeGet('conversation') as ConversationFace | undefined
    if (service === undefined || service === null) return
    if (service === this.wrapped) return
    this.unwrap()
    const originals = { send: service.send, sendSession: service.sendSession }
    const engine = this
    service.send = async function (this: { ctx?: unknown }, text: string) {
      await engine.gateSend(engine.sessionIdOf(this))
      return originals.send.call(this, text)
    }
    service.sendSession = async function (
      this: unknown,
      session: { sessionId?: string },
      text: string,
      imageIds: unknown,
      mode: unknown,
    ) {
      const sessionId = typeof session?.sessionId === 'string' && session.sessionId.length > 0
        ? session.sessionId
        : engine.currentSession()
      await engine.gateSend(sessionId)
      return originals.sendSession.call(this, session, text, imageIds, mode)
    }
    this.wrapped = service
    this.originals = originals
    this.log('conversation service wrapped by the peak gate')
  }

  private unwrap(): void {
    const service = this.wrapped
    const originals = this.originals
    this.wrapped = undefined
    this.originals = undefined
    if (service === undefined || originals === undefined) return
    if (service.send !== originals.send) {
      // The wrapper only replaces with its own functions; identity equality is
      // the guard that keeps a HMR-replaced instance from being clobbered.
      service.send = originals.send
      service.sendSession = originals.sendSession
    }
  }

  // ── gate flow ─────────────────────────────────────────────────────────────

  private async gateSend(sessionId: string): Promise<void> {
    if (this.disposed || sessionId === '') return
    if (!this.store.getSnapshot().enabled) return
    if (!this.isDeepseek(sessionId)) return
    if (this.prompting.has(sessionId)) throw new PeakGateCanceled()
    const config = await this.meterConfig()
    const budget = this.store.budgetFor(sessionId)
    const currentUsd = this.sessionCostUsd(sessionId)
    const spent = budget === undefined ? 0 : spentDisplay(budget, currentUsd, config.rate)
    const overBudget = budget !== undefined && spent >= budget.amount - EPSILON
    const peak = config.peakEnabled && isPeakNowUTC(Date.now(), config.windows)

    if (overBudget) {
      if (!(await this.continueFlow(sessionId, budget, spent, currentUsd, config, false))) {
        throw new PeakGateCanceled()
      }
      return
    }
    if (peak && budget === undefined) {
      if (!(await this.peakFlow(sessionId, currentUsd, config))) throw new PeakGateCanceled()
    }
  }

  /** Budget exhausted: ask to continue. 否 drops the budget (the monitor goes
   *  quiet; the next peak send asks again) and — only when this was detected
   *  mid-turn, never for a send-side gate — cancels the in-flight turn. */
  private async continueFlow(
    sessionId: string,
    budget: PeakBudgetRecord,
    spent: number,
    currentUsd: number,
    config: MeterConfig,
    cancelRunning: boolean,
  ): Promise<boolean> {
    this.prompting.add(sessionId)
    try {
      const decision = await this.askDecisionSafe(this.params({
        stage: 'continue',
        sessionId,
        budget: budget.amount,
        spent,
        config,
      }))
      if (decision !== 'proceed') {
        this.store.clearBudget(sessionId)
        if (cancelRunning) await this.cancelTurn(sessionId)
        return false
      }
      const amount = await this.askBudgetSafe(this.params({
        stage: 'continue-budget',
        sessionId,
        budget: budget.amount,
        spent,
        prefill: budget.amount,
        config,
      }))
      if (amount === null) {
        this.store.clearBudget(sessionId)
        if (cancelRunning) await this.cancelTurn(sessionId)
        return false
      }
      this.store.setBudget(sessionId, amount, this.sessionCostUsd(sessionId))
      return true
    } finally {
      this.prompting.delete(sessionId)
    }
  }

  /** Peak time without a budget: ask to proceed, then require a budget. */
  private async peakFlow(sessionId: string, currentUsd: number, config: MeterConfig): Promise<boolean> {
    this.prompting.add(sessionId)
    try {
      const decision = await this.askDecisionSafe(this.params({
        stage: 'peak',
        sessionId,
        budget: 0,
        spent: 0,
        config,
      }))
      if (decision !== 'proceed') return false
      const amount = await this.askBudgetSafe(this.params({
        stage: 'budget',
        sessionId,
        budget: 0,
        spent: 0,
        config,
      }))
      if (amount === null) return false
      this.store.setBudget(sessionId, amount, currentUsd)
      return true
    } finally {
      this.prompting.delete(sessionId)
    }
  }

  /** Dialog failures (busy/disposed) resolve as cancel — never as a send error. */
  private async askDecisionSafe(info: DialogParams): Promise<'proceed' | 'cancel'> {
    try {
      return await this.dialog.askDecision(info)
    } catch (error) {
      this.log(`peak dialog unavailable, canceling: ${String(error)}`)
      return 'cancel'
    }
  }

  private async askBudgetSafe(info: DialogParams): Promise<number | null> {
    try {
      return await this.dialog.askBudget(info)
    } catch (error) {
      this.log(`peak dialog unavailable, canceling: ${String(error)}`)
      return null
    }
  }

  private params(base: {
    readonly stage: DialogParams['stage']
    readonly sessionId: string
    readonly budget: number
    readonly spent: number
    readonly prefill?: number
    readonly config: MeterConfig
  }): DialogParams {
    return {
      stage: base.stage,
      sessionId: base.sessionId,
      peakLabel: beijingWindowLabel(base.config.windows),
      budget: base.budget,
      spent: base.spent,
      symbol: base.config.symbol,
      decimals: base.config.decimals,
      prefill: base.prefill ?? 0,
    }
  }

  // ── live budget monitor ───────────────────────────────────────────────────

  /** Tick check: running + budgeted + deepseek + over budget → continue flow. */
  private monitor(): void {
    if (this.disposed) return
    if (!this.store.getSnapshot().enabled) return
    const sessionId = this.currentSession()
    if (sessionId === '' || this.prompting.has(sessionId)) return
    const budget = this.store.budgetFor(sessionId)
    if (budget === undefined) return
    if (!this.isDeepseek(sessionId)) return
    if (!this.isRunning(sessionId)) return
    const engine = this
    void this.meterConfig().then((config) => {
      if (engine.disposed || engine.prompting.has(sessionId)) return
      const currentUsd = engine.sessionCostUsd(sessionId)
      const spent = spentDisplay(budget, currentUsd, config.rate)
      if (spent < budget.amount - EPSILON) return
      void engine.continueFlow(sessionId, budget, spent, currentUsd, config, true)
    }).catch(() => {
      // Meter unreachable: fail-open, next tick retries.
    })
  }

  // ── context / service reads ───────────────────────────────────────────────

  private safeGet(name: string): unknown {
    if (typeof this.ctx.get !== 'function') return undefined
    try {
      return this.ctx.get(name)
    } catch {
      return undefined
    }
  }

  private currentSession(): string {
    const current = this.ctx.sessions.current
    return typeof current === 'string' && current.length > 0 ? current : ''
  }

  /** The tracker rebinds this.ctx on `ctx.conversation.*` access; fall back to the open session. */
  private sessionIdOf(thisArg: { ctx?: unknown }): string {
    const sessions = this.ctx.sessions
    const bound = thisArg?.ctx
    if (bound !== undefined && typeof sessions.scopeOf === 'function') {
      const scoped = sessions.scopeOf(bound)
      if (typeof scoped === 'string' && scoped.length > 0) return scoped
    }
    return this.currentSession()
  }

  private isDeepseek(sessionId: string): boolean {
    const directories = this.safeGet('modelDirectories') as ModelDirectoryFace | undefined
    try {
      const current = directories?.directoryFor?.(sessionId)?.store?.getSnapshot()?.current
      const model = typeof current?.model === 'string' ? current.model : ''
      const provider = typeof current?.provider === 'string' ? current.provider : ''
      if (model !== '' || provider !== '') return `${provider} ${model}`.toLowerCase().includes('deepseek')
    } catch {
      // directoryFor throws for unknown scopes — treat as deepseek (this
      // instance defaults to deepseek-v4-flash; missing the gate costs money).
    }
    return true
  }

  private sessionCostUsd(sessionId: string): number {
    const binding = this.ctx.sessions.binding?.(sessionId) as SessionBindingFace | undefined
    const face = binding?.session?.projections?.faceOf?.(COST_USAGE_KEY)
    if (face === undefined) return 0
    const value = face.getSnapshot() as CostUsageView | undefined
    if (value === null || typeof value !== 'object') return 0
    const cost = Number(value?.cost)
    return Number.isFinite(cost) && cost > 0 ? cost : 0
  }

  private isRunning(sessionId: string): boolean {
    const binding = this.ctx.sessions.binding?.(sessionId) as SessionBindingFace | undefined
    return binding?.session?.getSnapshot?.()?.running === true
  }

  private async cancelTurn(sessionId: string): Promise<void> {
    try {
      const scope = this.ctx.sessions.scope?.(sessionId) as
        | { conversation?: { cancel(): Promise<void> } }
        | undefined
      await scope?.conversation?.cancel()
      this.log(`in-flight turn canceled for session ${sessionId}`)
    } catch (error) {
      this.log(`cancel turn failed: ${String(error)}`)
    }
  }

  /** Meter config with TTL cache; official windows/rate fallback on failure. */
  private meterConfig(): Promise<MeterConfig> {
    const cached = this.configCache
    if (cached !== undefined && Date.now() - cached.at < CONFIG_TTL_MS) {
      return Promise.resolve(cached.config)
    }
    if (this.configInFlight !== undefined) return this.configInFlight
    this.configInFlight = (async () => {
      try {
        const remote = this.safeGet('remote.costMeter') as MeterRemote | undefined
        if (remote === undefined || typeof remote.getState !== 'function') return FALLBACK_CONFIG
        const result = await remote.getState()
        const config = result?.value?.config
        // The meter's CostConfig uses `exchangeRate`; MeterConfig renames it to `rate`.
        const rate = Number(config?.exchangeRate)
        const decimals = Number(config?.decimals)
        const rawWindows = config?.peakWindows
        const windows: PeakWindow[] = Array.isArray(rawWindows)
          ? rawWindows.flatMap((w) => {
              const entry = w as Partial<PeakWindow> | null | undefined
              if (entry === null || typeof entry !== 'object') return []
              const start = Number(entry?.start)
              const end = Number(entry?.end)
              return Number.isFinite(start) && Number.isFinite(end) ? [{ start, end }] : []
            })
          : []
        const merged: MeterConfig = {
          rate: Number.isFinite(rate) && rate > 0 ? rate : DEFAULT_EXCHANGE_RATE,
          symbol: typeof config?.symbol === 'string' && config.symbol.length > 0 ? config.symbol : '¥',
          decimals: Number.isFinite(decimals) ? Math.max(0, Math.min(6, Math.floor(decimals))) : 2,
          peakEnabled: config?.peakEnabled !== false,
          windows: windows.length > 0 ? windows : FALLBACK_PEAK_WINDOWS,
        }
        this.configCache = { at: Date.now(), config: merged }
        return merged
      } catch (error) {
        this.log(`meter config unavailable, using fallback: ${String(error)}`)
        this.configCache = { at: Date.now(), config: FALLBACK_CONFIG }
        return FALLBACK_CONFIG
      } finally {
        this.configInFlight = undefined
      }
    })()
    return this.configInFlight
  }
}
