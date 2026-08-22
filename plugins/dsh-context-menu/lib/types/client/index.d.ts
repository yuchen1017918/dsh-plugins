/** dsh-context-menu Web client: intercept `contextmenu` on chat message rows,
 *  sidebar session rows, and the blank conversation pane, and open a themed
 *  context menu. Selecting text inside the conversation pane pops up a
 *  floating 复制 / 引用 toolbar (selection-toolbar.ts). Selected text keeps
 *  the native right-click menu (copy the selection); composer and everything
 *  else keep their native menus. */
import type { ClientContext } from './contracts.js';
export declare const name = "dsh-context-menu-client";
export declare const inject: string[];
/**
 * Client plugin body: dictionaries, styles, and the capture-phase
 * contextmenu delegate.
 */
export declare function apply(ctx: ClientContext): void;
