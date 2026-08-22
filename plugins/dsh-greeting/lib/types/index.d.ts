/** Cordis Host shell for the new-conversation greeting plugin.
 *  Every behavior is client-side (hero DOM injection + draft writes), so this
 *  host half only exists to publish the Web client bundle. The cordis
 *  Context face is a local structural pin: the import is type-only and the
 *  host half reads nothing off it. */
/** Structural cordis context pin (erased at build; never read). */
interface ContextLike {
    [key: string]: unknown;
}
export declare const name = "dsh-greeting";
export declare const inject: readonly [];
export declare function apply(_ctx: ContextLike): void;
export {};
