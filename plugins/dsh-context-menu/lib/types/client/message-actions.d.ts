/** Chat-message context menu: resolve the right-clicked message row against
 *  the runtime conversation snapshot (session face) and compose the menu.
 *  Node data supplies the clean raw text / markdown; the DOM supplies the
 *  rendered fallback for kinds without raw text (tool cards, commands). */
import type { ClientContext } from './contracts.js';
import type { Translate } from './contracts.js';
export interface MessageInfo {
    kind: string;
    key: string;
    anchorSeq?: number;
    nodeId?: string;
    /** Raw text source (user/steering plain text, assistant markdown source). */
    rawText?: string;
    /** Rendered DOM text (buttons and the actions strip stripped). */
    renderedText: string;
    /** Whether a fork can anchor at this row. */
    branchable: boolean;
    branchSeq?: number;
}
/** Resolve the message behind a `[data-chat-anchor-key]` row. */
export declare function resolveMessage(ctx: ClientContext, sessionId: string | undefined, row: HTMLElement): MessageInfo;
/** Compose and open the message menu. */
export declare function openMessageMenu(ctx: ClientContext, t: Translate, row: HTMLElement, x: number, y: number): void;
