/** "修改" button under user-sent messages, styled after the official
 *  MessageIconActions copy button (same hashed action class, aria-label, and
 *  the official IconEditOutline16 pencil glyph).
 *
 *  v4 semantics — editing happens IN THIS SESSION, inside the message bubble
 *  (no fork, no new session): the bubble swaps to an inline edit box with
 *  取消 / 发送 buttons, ←/→ arrows that browse the message's own versions
 *  (v1 = original, vN = latest), and an edit counter (已修改 n 次). Sending
 *  appends the edited text as a new user message through the official scoped
 *  `conversation.send` verb — the transcript is append-only on the host, so a
 *  new message is the only honest rewrite; the original row keeps a small
 *  counter badge. Version history lives in localStorage keyed by
 *  session+message (per-browser). */
import type { ClientContext, Translate } from './contracts.js';
/**
 * Mount the injected 修改 buttons + edit boxes; returns the disposer.
 * @param ctx - client root context.
 * @param t - locale translate.
 */
export declare function installUserMessageEditButtons(ctx: ClientContext, t: Translate): () => void;
