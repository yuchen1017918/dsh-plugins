/** Cordis Host shell for the right-click context menu plugin.
 *  Every action is client-side (DOM copy, composer insert, sessions fork), so
 *  this host half only exists to publish the Web client bundle. */
import type { Context } from '@deepseek-ai/cordis';
export declare const name = "dsh-context-menu";
export declare const inject: readonly [];
export declare function apply(_ctx: Context): void;
