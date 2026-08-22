/** dsh-greeting Web client: a time-of-day greeting and recommended-prompt
 *  chips on the new-conversation hero (`[data-phase='hero']`).
 *
 *  The hero is a React-owned flex column (glow svg → headline → workspace
 *  row → input bar) under `[data-composer-seat]`. The official hero slots
 *  are single-kind and already taken, so this plugin injects two DOM blocks
 *  — greeting after the headline, chips before the input bar — and a
 *  MutationObserver keeps them in place (React may drop foreign nodes on
 *  re-render; the observer re-injects and removes them when the phase
 *  leaves hero).
 *
 *  Chip click writes the draft through the authoritative input shell
 *  (`conversation.input.shell(id).setDraft`); on a cold no-session start it
 *  first starts a blank session via `workspaces.startSession()` (the same
 *  flow as the sidebar New Session button) and lands the draft once the
 *  session opens. With no workspace at all it falls back to a raw textarea
 *  fill. */
import type { ClientContext } from './contracts.js';
export declare const name = "dsh-greeting-client";
export declare const inject: string[];
/** Install greeting + prompts and keep them in place until disposed. */
export declare function installGreeting(ctx: ClientContext): () => void;
/** Client plugin body: styles + the hero greeting blocks. */
export declare function apply(ctx: ClientContext): void;
