/** Injected styles for the greeting block and the recommended-prompt chips.
 *  Every token rides the DSH design-token custom properties with a literal
 *  fallback so the blocks stay legible if the tokens ever move. */
/** Inject the stylesheet once; returns the disposer. */
export declare function installStyles(): () => void;
