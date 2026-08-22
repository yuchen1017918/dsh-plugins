/** Sidebar session-row context menu: match the right-clicked `[role=treeitem]`
 *  row against the session list snapshot by display title (longest match wins;
 *  no match means the row is a workspace row or a search result we do not own,
 *  so the native menu stays). Actions ride the sessions service. */
import type { ClientContext, SessionSummaryLike, Translate } from './contracts.js';
/** Resolve the session behind a treeitem row, if any. */
export declare function resolveSession(ctx: ClientContext, row: HTMLElement): SessionSummaryLike | undefined;
/** Compose and open the session-row menu. */
export declare function openSessionMenu(ctx: ClientContext, t: Translate, session: SessionSummaryLike, x: number, y: number): void;
