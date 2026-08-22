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
    amount: number;
    /** costUsage projection cost (USD) at the moment the budget was set. */
    usdBaseline: number;
    /** Epoch ms when the budget was set. */
    setAt: number;
}
export interface PeakBudgetSnapshot {
    /** Whether the peak-time send gate is active. */
    enabled: boolean;
    /** Per-session budget records. */
    records: Record<string, PeakBudgetRecord>;
}
export interface StorageAdapter {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
}
export interface PeakWindow {
    start: number;
    end: number;
}
/** Official DeepSeek peak windows (UTC hours, half-open [start, end)) —
 *  the fallback when the cost-meter service cannot be reached. */
export declare const FALLBACK_PEAK_WINDOWS: readonly PeakWindow[];
/** dsh-cost-meter defaultConfig's display-layer USD → currency rate. */
export declare const DEFAULT_EXCHANGE_RATE = 7.2;
/** window.localStorage guarded for privacy mode / non-browser runs. */
export declare function windowStorage(): StorageAdapter;
/** Mutable store with localStorage persistence and snapshot-subscribe face. */
export declare class PeakBudgetStore {
    private readonly storage;
    private snapshot;
    private readonly listeners;
    constructor(storage?: StorageAdapter);
    getSnapshot: () => PeakBudgetSnapshot;
    subscribe: (listener: () => void) => (() => void);
    setEnabled(enabled: boolean): void;
    budgetFor(sessionId: string): PeakBudgetRecord | undefined;
    setBudget(sessionId: string, amount: number, usdBaseline: number): void;
    clearBudget(sessionId: string): void;
    private commit;
}
/** Whether atMs (epoch ms) falls inside one of the UTC-hour windows. */
export declare function isPeakNowUTC(atMs: number, windows: readonly PeakWindow[] | undefined | null): boolean;
/** Windows rendered as Beijing-time ranges, e.g. "09:00–12:00、14:00–18:00". */
export declare function beijingWindowLabel(windows: readonly PeakWindow[] | undefined | null): string;
/** USD cost → display currency amount. */
export declare function toDisplay(usd: number, exchangeRate: number | undefined): number;
/** Display-currency amount already spent against a budget record. */
export declare function spentDisplay(record: PeakBudgetRecord, currentUsd: number, exchangeRate: number | undefined): number;
/** Format a display-currency amount with symbol and decimals (truncate-safe). */
export declare function formatDisplay(amount: number, symbol: string, decimals: number | undefined): string;
/** Parse a positive decimal from the budget input; null when invalid. */
export declare function parseBudgetAmount(raw: string): number | null;
