/** Injected styles for the context menu card and the transient toast.
 *  The card mirrors the DSH MenuDropdown design tokens (surface, inverted
 *  hairline border, shadow-lv3, 4px inset padding, r12) so a right-click menu
 *  looks native; every token carries a literal fallback for safety. */
/** Install the stylesheet once; idempotent across re-applies. */
export declare function installStyles(): void;
