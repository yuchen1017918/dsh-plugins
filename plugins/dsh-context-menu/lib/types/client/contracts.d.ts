/** Structural typings for the DSH client context this plugin consumes.
 *  The real context is a cordis Context merged with the runtime/locale
 *  services; these interfaces only pin the members the plugin actually
 *  touches so the bundle never needs the real packages at build time. */
export type Translate = (key: ContextLocaleKey, params?: Record<string, unknown>) => string;
export interface ObservableSnapshotLike<T> {
    getSnapshot(): T;
    subscribe(listener: () => void): () => void;
}
export interface SessionSummaryLike {
    id: string;
    displayTitle: string;
    blank?: boolean;
}
export interface SessionListStateLike {
    current?: string;
    byId: Record<string, SessionSummaryLike>;
}
/** One visible chat node as published by the runtime conversation snapshot. */
export interface ChatNodeLike {
    key: string;
    kind: string;
    id?: string;
    anchorSeq?: number;
    data?: unknown;
}
export interface ChatNodeStoreLike {
    get(key: string): ChatNodeLike | undefined;
}
export interface SessionFaceLike {
    getSnapshot(): {
        chat?: {
            nodes?: ChatNodeStoreLike;
        };
    };
}
export interface SessionsServiceLike {
    readonly list: ObservableSnapshotLike<SessionListStateLike>;
    scope(id: string): unknown;
    sessionOf(ctx: unknown): SessionFaceLike | undefined;
    fork(opts: {
        sessionId: string;
        atSeq?: number;
        increaseTitle?: boolean;
    }): Promise<string>;
    open(id: string): void;
}
/** Scope-addressed conversation service (root singleton in the web app). */
export interface ConversationServiceLike {
    /** Send one prompt into the calling scope's session (queued turn). */
    send(text: string): Promise<void>;
    input: {
        /** Resolve the per-session input shell for a session-scope ctx; its
         *  setDraft is the authoritative draft write path. */
        for(actx: unknown): {
            setDraft(text: string): void;
        };
    };
}
export interface ClientContext {
    effect(factory: () => void | (() => void), label?: string): void;
    locale: {
        register(namespace: string, dictionaries: {
            readonly zh: Record<string, string>;
            readonly en: Record<string, string>;
        }): () => void;
        bind(namespace: string): Translate;
    };
    sessions: SessionsServiceLike;
    conversation: ConversationServiceLike;
}
import type { en } from './locales.js';
export type ContextLocaleKey = keyof typeof en;
