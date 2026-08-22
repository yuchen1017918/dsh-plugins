/** Client runtime over the dsh-cost-meter `remote.costMeter` Typert service:
 *  ledger snapshots (today/month/total tokens & cost, history, balance) are
 *  fetched with getState and refreshed through refreshBalance. Failures are
 *  logged to the browser console with a [dsh-cost-panel] prefix and retried
 *  every 5s while the panel stays open (the Typert namespace can mount after
 *  this plugin's apply). */
import type { ClientContext } from './contracts.js';
export interface SessionAggregate {
    id: string;
    input: number;
    output: number;
    cacheRead: number;
    cacheWrite: number;
    reasoning?: number;
    calls: number;
    cost: number;
}
export interface DayAggregate {
    date: string;
    input: number;
    output: number;
    cacheRead: number;
    cacheWrite: number;
    reasoning?: number;
    calls: number;
    cost: number;
    byProviderModel?: Record<string, unknown>;
    sessions: SessionAggregate[];
}
export interface BalanceState {
    status: 'off' | 'ok' | 'error';
    message: string;
    fetchedAt: number;
    currency: string;
    totalBalance: number;
    grantedBalance: number;
    toppedUpBalance: number;
}
export interface PeakWindow {
    start: number;
    end: number;
}
export interface CostConfig {
    currency: string;
    symbol: string;
    decimals: number;
    peakEnabled: boolean;
    peakWindows: PeakWindow[];
    /** Display-layer USD → currency rate (ledger costs stay USD). */
    exchangeRate?: number;
    budget?: {
        enabled: boolean;
        amount: number;
    };
}
export interface CostState {
    today: DayAggregate;
    month: DayAggregate;
    total: DayAggregate;
    budgetUsed: number;
    balance: BalanceState;
    history: DayAggregate[];
    config: CostConfig;
    meta: {
        now: number;
        dayKey: string;
        monthKey: string;
    };
}
export type CostClientState = {
    status: 'loading';
    error: null;
    state: null;
} | {
    status: 'ready';
    error: null;
    state: CostState;
} | {
    status: 'error';
    error: string;
    state: CostState | null;
};
export interface CostRuntime {
    source: {
        subscribe(listener: () => void): () => void;
        getSnapshot(): CostClientState;
    };
    refresh(): Promise<void>;
    refreshBalance(): Promise<void>;
}
export declare function createCostRuntime(ctx: ClientContext): CostRuntime;
