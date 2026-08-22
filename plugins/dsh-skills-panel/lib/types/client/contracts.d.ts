import type { PanelClientState, PanelRuntime } from './runtime.js';
import type { PanelLocaleKey } from './locales.js';
export type Translate = (key: PanelLocaleKey, params?: Record<string, unknown>) => string;
export interface SelectorHook<T> {
    <Selected>(selector: (value: T) => Selected): Selected;
}
export interface PanelViewProps {
    readonly t: Translate;
    readonly usePanelState: SelectorHook<PanelClientState>;
    readonly refresh: () => Promise<void>;
    readonly setSkillEnabled: (name: string, enabled: boolean) => Promise<boolean>;
    readonly setMcpEnabled: (id: string, enabled: boolean) => Promise<boolean>;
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
    remote: {
        $mount(contribution: unknown): Promise<() => void>;
    };
    sessions: {
        readonly current?: string;
    };
    get?(name: string): unknown;
}
export type { PanelRuntime };
