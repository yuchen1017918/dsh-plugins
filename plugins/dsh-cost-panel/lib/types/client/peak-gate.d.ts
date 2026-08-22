/** Peak-time send gate + per-session budget enforcement.
 *
 *  Mechanics (all verified against the harness client source):
 *  - The composer's ordinary send path funnels through
 *    `ctx.get('conversation').sendSession(...)` (ui-conversation InputHub.sink),
 *    so replacing that method (and `send`) on the live cordis Service instance
 *    intercepts Enter/button sends, image sends and busy-state steers alike.
 *    A rejected gate silently restores the draft (hub.sink catch) — the user's
 *    「否」 cancels the send without losing the message.
 *  - The cordis Service tracker resolves methods off the instance per call, so
 *    own-property replacements survive `ctx.conversation.*` proxy access.
 *  - Live session cost comes from the dsh-cost-meter `costUsage` session
 *    projection (`session.projections.faceOf('costUsage')`, USD, push-updated
 *    during turns); peak windows / exchange rate come from its getState config
 *    with an official-fallback when the service is unreachable (fail-open:
 *    data failures never block sends).
 *  - The conversation service may mount after this plugin (apply order), so the
 *    wrapper polls and re-wraps when a new instance appears (HMR-safe); the
 *    disposer restores the original methods.
 *  - A 1.5s monitor tick checks the running current session: budget exceeded
 *    mid-turn pops 「是否继续对话」 — 否 cancels the in-flight turn through
 *    `scope.conversation.cancel()`, 是 asks for a fresh budget and continues.
 */
import type { ClientContext } from './contracts.js';
import { PeakBudgetStore } from './peak-budget.js';
import type { PeakDialogController } from './peak-dialog.js';
export declare class PeakGateCanceled extends Error {
    constructor();
}
/** Engine factory kept thin so the plugin entry stays readable. */
export declare function createPeakGate(options: {
    readonly ctx: ClientContext;
    readonly store: PeakBudgetStore;
    readonly dialog: PeakDialogController;
    readonly log?: (message: string) => void;
}): {
    start(): () => void;
};
