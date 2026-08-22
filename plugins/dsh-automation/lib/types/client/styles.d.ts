/**
 * Install namespaced token-only styles and remove them when the plugin unloads.
 * Every apply re-injects: DSH's soft reload can dispose the previous bundle's
 * style after this one already ran the guard, leaving the panel unstyled.
 * A MutationObserver self-heals the node if anything else removes it.
 */
export declare function installStyles(): () => void;
