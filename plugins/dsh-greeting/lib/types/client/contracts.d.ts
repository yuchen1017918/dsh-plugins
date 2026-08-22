/** Structural typings for the DSH client context this plugin consumes.
 *  The real context is a cordis Context merged with the runtime services;
 *  these interfaces only pin the members the plugin actually touches so the
 *  bundle never needs the real packages at build time. */
export interface ObservableSnapshotLike<T> {
    getSnapshot(): T;
    subscribe(listener: () => void): () => void;
}
export interface SessionListStateLike {
    current?: string;
    byId?: Record<string, unknown>;
}
export interface SessionsServiceLike {
    readonly list: ObservableSnapshotLike<SessionListStateLike>;
}
/** Scope-addressed conversation service (root singleton in the web app). */
export interface ConversationServiceLike {
    input: {
        /** Resolve the per-session input shell by id; setDraft is the
         *  authoritative draft write path. Throws when the session has no
         *  binding (callers fall back to a raw textarea fill). */
        shell(id: string): {
            setDraft(text: string): void;
        };
    };
}
export interface WorkspacesServiceLike {
    /** Start a New Session like the sidebar button: current workspace first,
     *  then the recent one; with none, clear into the no-session view. */
    startSession(workspaceId?: string): void;
}
export interface ClientContext {
    effect(factory: () => void | (() => void), label?: string): void;
    sessions: SessionsServiceLike;
    conversation: ConversationServiceLike;
    workspaces: WorkspacesServiceLike;
}
