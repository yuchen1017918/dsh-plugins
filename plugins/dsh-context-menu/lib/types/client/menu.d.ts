/** Dependency-free context menu singleton: one fixed-position card appended
 *  to <body>, opened at pointer coordinates with viewport clamping, closed by
 *  outside pointer-down / Escape / scroll / blur, with Arrow/Enter keyboard
 *  navigation. Styled by styles.ts against the DSH design tokens. */
export type MenuIcon = 'copy' | 'markdown' | 'quote' | 'branch' | 'id' | 'open' | 'session' | 'chevron-left' | 'chevron-right';
export interface MenuItem {
    label: string;
    icon?: MenuIcon;
    disabled?: boolean;
    danger?: boolean;
    onSelect: () => void;
}
export type MenuEntry = MenuItem | {
    separator: true;
};
/** 16px outline icon element (currentColor), shared by menu and toolbar. */
export declare function createMenuIcon(name: MenuIcon, size?: number): SVGSVGElement;
declare class ContextMenuHost {
    private root;
    private buttons;
    private entries;
    private highlighted;
    private disposers;
    open(x: number, y: number, entries: MenuEntry[]): void;
    close(): void;
    private ensureRoot;
    private setHighlight;
    private move;
    private installGlobalDisposers;
}
export declare const contextMenu: ContextMenuHost;
/** Transient bottom-center pill (1.4s), single instance. */
export declare function showToast(text: string): void;
/** Clipboard write with a safe fallback for non-secure contexts. */
export declare function copyToClipboard(text: string): Promise<boolean>;
export {};
