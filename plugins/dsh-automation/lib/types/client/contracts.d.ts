import type { AutomationClientState, AutomationRuntime } from './runtime.js';
import type { AutomationLocaleKey } from './locales.js';
export type Translate = (key: AutomationLocaleKey, params?: Record<string, unknown>) => string;
export interface SelectorHook<T> {
    <Selected>(selector: (value: T) => Selected): Selected;
}
export interface AutomationViewProps {
    readonly sessionId: string;
    readonly t: Translate;
    readonly useAutomationState: SelectorHook<AutomationClientState>;
    readonly refresh: AutomationRuntime['refresh'];
    readonly createAutomation: AutomationRuntime['createAutomation'];
    readonly mutateAutomation: AutomationRuntime['mutateAutomation'];
    readonly runNow: AutomationRuntime['runNow'];
    readonly markRunRead: AutomationRuntime['markRunRead'];
    readonly openSession: (runId: string, sessionId: string) => Promise<void>;
}
export interface ClientRpc {
    call(channel: string, endpoint: string, payload: unknown, signal?: AbortSignal): Promise<unknown>;
}
export interface ClientContext {
    effect(factory: () => void | (() => void), label?: string): void;
    connection: {
        readonly rpc: ClientRpc;
    };
    sessions: {
        readonly current?: string;
        refresh(): Promise<void>;
        open(sessionId: string): void;
        create?(opts?: {
            workspaceId?: string;
            cwd?: string;
            sessionId?: string;
        }): Promise<string>;
    };
    locale: {
        register(namespace: string, dictionaries: {
            readonly zh: Record<string, string>;
            readonly en: Record<string, string>;
        }): () => void;
        bind(namespace: string): Translate;
        subscribe?(listener: () => void): () => void;
    };
    workspaces?: {
        readonly recentWorkspaceId?: string;
        list?: {
            subscribe(listener: () => void): () => void;
            getSnapshot(): {
                readonly items: readonly {
                    readonly workspaceId: string;
                    readonly path: string;
                }[];
            };
        };
    };
}
