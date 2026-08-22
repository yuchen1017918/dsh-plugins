/** Peak-hour gate domain logic, free of DOM/React so it runs under plain
 *  node for smoke tests: budget persistence, UTC peak-window math, and
 *  USD → display-currency conversion.
 *
 *  Currency口径 (matches dsh-cost-meter):
 *  - costUsage projection / ledger costs are stored in USD;
 *  - the user-facing budget is entered in display currency (e.g. ¥);
 *  - spent = (currentUsd − usdBaseline) × exchangeRate.
 */

export interface PeakBudgetRecord {
  /** Budget ceiling in display currency (e.g. ¥). */
  amount: number
  /** costUsage projection cost (USD) at the moment the budget was set. */
  usdBaseline: number
  /** Epoch ms when the budget was set. */
  setAt: number
}

export interface PeakBudgetSnapshot {
  /** Whether the peak-time send gate is active. */
  enabled: boolean
  /** Per-session budget records. */
  records: Record<string, PeakBudgetRecord>
}

export interface StorageAdapter {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export interface PeakWindow {
  start: number
  end: number
}

const STORAGE_KEY = 'dsh-cost-panel:peak-budget:v1'

/** Official DeepSeek peak windows (UTC hours, half-open [start, end)) —
 *  the fallback when the cost-meter service cannot be reached. */
export const FALLBACK_PEAK_WINDOWS: readonly PeakWindow[] = [
  { start: 1, end: 4 },
  { start: 6, end: 10 },
]

/** dsh-cost-meter defaultConfig's display-layer USD → currency rate. */
export const DEFAULT_EXCHANGE_RATE = 7.2

const EMPTY_SNAPSHOT: PeakBudgetSnapshot = { enabled: true, records: {} }

function parseSnapshot(raw: string | null): PeakBudgetSnapshot {
  if (raw === null || raw === '') return { enabled: true, records: {} }
  try {
    const parsed = JSON.parse(raw) as Partial<PeakBudgetSnapshot>
    const enabled = parsed.enabled !== false
    const records: Record<string, PeakBudgetRecord> = {}
    const rawRecords = parsed.records
    if (rawRecords !== null && typeof rawRecords === 'object') {
      for (const [id, value] of Object.entries(rawRecords)) {
        if (value === null || typeof value !== 'object') continue
        const record = value as Partial<PeakBudgetRecord>
        const amount = Number(record.amount)
        const usdBaseline = Number(record.usdBaseline)
        const setAt = Number(record.setAt)
        if (!Number.isFinite(amount) || amount <= 0) continue
        if (!Number.isFinite(usdBaseline) || usdBaseline < 0) continue
        records[id] = { amount, usdBaseline, setAt: Number.isFinite(setAt) ? setAt : Date.now() }
      }
    }
    return { enabled, records }
  } catch {
    // Corrupted storage never blocks the plugin: start from an empty ledger.
    return { enabled: true, records: {} }
  }
}

function memoryStorage(): StorageAdapter {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => { map.set(key, value) },
    removeItem: (key) => { map.delete(key) },
  }
}

/** window.localStorage guarded for privacy mode / non-browser runs. */
export function windowStorage(): StorageAdapter {
  if (typeof window === 'undefined') return memoryStorage()
  try {
    const storage = window.localStorage
    if (storage === null || storage === undefined) return memoryStorage()
    return {
      getItem: (key) => storage.getItem(key),
      setItem: (key, value) => { storage.setItem(key, value) },
      removeItem: (key) => { storage.removeItem(key) },
    }
  } catch {
    return memoryStorage()
  }
}

/** Mutable store with localStorage persistence and snapshot-subscribe face. */
export class PeakBudgetStore {
  private snapshot: PeakBudgetSnapshot
  private readonly listeners = new Set<() => void>()

  constructor(private readonly storage: StorageAdapter = windowStorage()) {
    this.snapshot = parseSnapshot(storage.getItem(STORAGE_KEY))
  }

  getSnapshot = (): PeakBudgetSnapshot => this.snapshot

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  setEnabled(enabled: boolean): void {
    if (this.snapshot.enabled === enabled) return
    this.commit({ ...this.snapshot, enabled })
  }

  budgetFor(sessionId: string): PeakBudgetRecord | undefined {
    return this.snapshot.records[sessionId]
  }

  setBudget(sessionId: string, amount: number, usdBaseline: number): void {
    if (!Number.isFinite(amount) || amount <= 0) return
    const record: PeakBudgetRecord = {
      amount,
      usdBaseline: Math.max(0, Number.isFinite(usdBaseline) ? usdBaseline : 0),
      setAt: Date.now(),
    }
    this.commit({ ...this.snapshot, records: { ...this.snapshot.records, [sessionId]: record } })
  }

  clearBudget(sessionId: string): void {
    if (this.snapshot.records[sessionId] === undefined) return
    const records = { ...this.snapshot.records }
    delete records[sessionId]
    this.commit({ ...this.snapshot, records })
  }

  private commit(next: PeakBudgetSnapshot): void {
    this.snapshot = next
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Storage unavailable (quota/privacy): keep the in-memory state.
    }
    for (const listener of [...this.listeners]) listener()
  }
}

// ── peak-window math ───────────────────────────────────────────────────────

/** Whether atMs (epoch ms) falls inside one of the UTC-hour windows. */
export function isPeakNowUTC(atMs: number, windows: readonly PeakWindow[] | undefined | null): boolean {
  if (!Array.isArray(windows) || windows.length === 0) return false
  const hour = new Date(atMs).getUTCHours()
  return windows.some((w) => {
    const start = Number(w?.start)
    const end = Number(w?.end)
    if (!Number.isFinite(start) || !Number.isFinite(end)) return false
    if (start < end) return hour >= start && hour < end
    // Overnight window (not produced by the official table, handled anyway).
    return hour >= start || hour < end
  })
}

const BEIJING_OFFSET_HOURS = 8

function twoDigitHour(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24
  return `${String(normalized).padStart(2, '0')}:00`
}

/** Windows rendered as Beijing-time ranges, e.g. "09:00–12:00、14:00–18:00". */
export function beijingWindowLabel(windows: readonly PeakWindow[] | undefined | null): string {
  if (!Array.isArray(windows) || windows.length === 0) return ''
  const parts = windows
    .map((w) => {
      const start = Number(w?.start)
      const end = Number(w?.end)
      if (!Number.isFinite(start) || !Number.isFinite(end)) return ''
      return `${twoDigitHour(start + BEIJING_OFFSET_HOURS)}–${twoDigitHour(end + BEIJING_OFFSET_HOURS)}`
    })
    .filter((part) => part !== '')
  return parts.join('、')
}

// ── currency conversion ────────────────────────────────────────────────────

/** USD cost → display currency amount. */
export function toDisplay(usd: number, exchangeRate: number | undefined): number {
  const rate = Number(exchangeRate)
  const effective = Number.isFinite(rate) && rate > 0 ? rate : DEFAULT_EXCHANGE_RATE
  return Math.max(0, Number(usd) || 0) * effective
}

/** Display-currency amount already spent against a budget record. */
export function spentDisplay(
  record: PeakBudgetRecord,
  currentUsd: number,
  exchangeRate: number | undefined,
): number {
  const current = Number.isFinite(currentUsd) && currentUsd > 0 ? currentUsd : 0
  return toDisplay(Math.max(0, current - record.usdBaseline), exchangeRate)
}

/** Format a display-currency amount with symbol and decimals (truncate-safe). */
export function formatDisplay(amount: number, symbol: string, decimals: number | undefined): string {
  const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0
  const d = Number.isFinite(decimals) ? Math.max(0, Math.min(6, Math.floor(decimals as number))) : 2
  return `${symbol}${safe.toFixed(d)}`
}

/** Parse a positive decimal from the budget input; null when invalid. */
export function parseBudgetAmount(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') return null
  const amount = Number(trimmed)
  if (!Number.isFinite(amount) || amount <= 0) return null
  return amount
}
