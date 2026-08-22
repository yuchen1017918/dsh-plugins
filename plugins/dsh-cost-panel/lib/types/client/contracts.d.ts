import type { CostClientState, CostRuntime } from './runtime.js';
import type { CostLocaleKey } from './locales.js';
import type { PeakBudgetSnapshot } from './peak-budget.js';
export type Translate = (key: CostLocaleKey, params?: Record<string, unknown>) => string;
export interface SelectorHook<T> {
    <Selected>(selector: (value: T) => Selected): Selected;
}
export interface PeakGatePanelProps {
    /** Reactive peak-gate snapshot (feature toggle + per-session budgets). */
    readonly usePeakState: SelectorHook<PeakBudgetSnapshot>;
    readonly setPeakEnabled: (enabled: boolean) => void;
    readonly clearBudget: (sessionId: string) => void;
}
export interface CostViewProps {
    readonly t: Translate;
    readonly useCostState: SelectorHook<CostClientState>;
    readonly refresh: () => Promise<void>;
    readonly refreshBalance: () => Promise<void>;
}
export interface ClientContext {
    effect(factory: () => void | (() => void), label?: string): void;
    locale: {
        register(namespace: string, dictionaries: {
            readonly zh: Record<string, string>;
            readonly en: Record<string, string>;
        }): () => void;
        bind(namespace: string): Translate;
        subscribe?(listener: () => void): () => void;
    };
    sessions: {
        readonly current?: string;
        scope?(id: string): unknown;
        binding?(id: string): unknown;
        scopeOf?(ctx: unknown): unknown;
    };
    get?(name: string): unknown;
}
export type { CostRuntime };
