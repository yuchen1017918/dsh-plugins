/** Client runtime over the dsh-cost-meter `remote.costMeter` Typert service:
 *  ledger snapshots (today/month/total tokens & cost, history, balance) are
 *  fetched with getState and refreshed through refreshBalance. Failures are
 *  logged to the browser console with a [dsh-cost-panel] prefix and retried
 *  every 5s while the panel stays open (the Typert namespace can mount after
 *  this plugin's apply). */

import type { ClientContext } from './contracts.js'

export interface SessionAggregate {
  id: string
  input: number
  output: number
  cacheRead: number
  cacheWrite: number
  reasoning?: number
  calls: number
  cost: number
}

export interface DayAggregate {
  date: string
  input: number
  output: number
  cacheRead: number
  cacheWrite: number
  reasoning?: number
  calls: number
  cost: number
  byProviderModel?: Record<string, unknown>
  sessions: SessionAggregate[]
}

export interface BalanceState {
  status: 'off' | 'ok' | 'error'
  message: string
  fetchedAt: number
  currency: string
  totalBalance: number
  grantedBalance: number
  toppedUpBalance: number
}

export interface PeakWindow {
  start: number
  end: number
}

export interface CostConfig {
  currency: string
  symbol: string
  decimals: number
  peakEnabled: boolean
  peakWindows: PeakWindow[]
  /** Display-layer USD → currency rate (ledger costs stay USD). */
  exchangeRate?: number
  budget?: { enabled: boolean; amount: number }
}

export interface CostState {
  today: DayAggregate
  month: DayAggregate
  total: DayAggregate
  budgetUsed: number
  balance: BalanceState
  history: DayAggregate[]
  config: CostConfig
  meta: { now: number; dayKey: string; monthKey: string }
}

export type CostClientState =
  | { status: 'loading'; error: null; state: null }
  | { status: 'ready'; error: null; state: CostState }
  | { status: 'error'; error: string; state: CostState | null }

export interface CostRuntime {
  source: {
    subscribe(listener: () => void): () => void
    getSnapshot(): CostClientState
  }
  refresh(): Promise<void>
  refreshBalance(): Promise<void>
}

interface CostMeterRemote {
  getState(): Promise<{ ok: boolean; error?: { message?: string }; value?: CostState } | null>
  refreshBalance(): Promise<{ ok: boolean; error?: { message?: string }; value?: CostState } | null>
}

const log = (...args: unknown[]): void => {
  try {
    console.log('[dsh-cost-panel]', ...args)
  } catch {
    /* noop */
  }
}

export function createCostRuntime(ctx: ClientContext): CostRuntime {
  let snapshot: CostClientState = { status: 'loading', error: null, state: null }
  const listeners = new Set<() => void>()
  let reloading = false
  let retryTimer: ReturnType<typeof setTimeout> | undefined

  const emit = (next: CostClientState): void => {
    snapshot = next
    for (const listener of [...listeners]) listener()
  }

  const getRemote = (): CostMeterRemote | undefined => {
    if (typeof ctx.get !== 'function') {
      log('ctx.get is missing from the client context')
      return undefined
    }
    try {
      const service = ctx.get('remote.costMeter')
      if (service === undefined || service === null) {
        log('remote.costMeter service not registered yet')
        return undefined
      }
      log('remote.costMeter service resolved')
      return service as CostMeterRemote
    } catch (error) {
      log('ctx.get("remote.costMeter") threw:', error)
      return undefined
    }
  }

  const call = async (method: 'getState' | 'refreshBalance'): Promise<CostState | null> => {
    const costMeter = getRemote()
    if (costMeter === undefined) throw new Error('remote.costMeter unavailable (dsh-cost-meter host not loaded)')
    const result = await costMeter[method]()
    log(`${method} result:`, result)
    if (result === null || typeof result !== 'object' || result.ok !== true) {
      throw new Error(result?.error?.message ?? `costMeter.${method} failed`)
    }
    return result.value ?? null
  }

  const scheduleRetry = (): void => {
    if (retryTimer !== undefined) return
    retryTimer = setTimeout(() => {
      retryTimer = undefined
      void reload()
    }, 5_000)
  }

  const reload = async (): Promise<void> => {
    if (reloading) return
    reloading = true
    const prev = snapshot
    try {
      const state = await call('getState')
      if (state !== null) emit({ status: 'ready', error: null, state })
      else emit({ status: 'error', error: 'getState returned no state', state: prev.state })
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      log('reload failed:', message)
      emit({ status: 'error', error: message, state: prev.state })
      scheduleRetry()
    } finally {
      reloading = false
    }
  }

  const refreshBalance = async (): Promise<void> => {
    try {
      const state = await call('refreshBalance')
      if (state !== null) emit({ status: 'ready', error: null, state })
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      log('refreshBalance failed:', message)
      emit({ status: 'error', error: message, state: snapshot.state })
      scheduleRetry()
    }
  }

  return {
    source: {
      subscribe: (listener) => {
        listeners.add(listener)
        return () => { listeners.delete(listener) }
      },
      getSnapshot: () => snapshot,
    },
    refresh: reload,
    refreshBalance,
  }
}
