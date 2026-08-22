/** Framework-neutral open/close state shared by the sidebar entry and panel. */
export interface AutomationPanelSnapshot {
    open: boolean;
}
export declare class AutomationPanelController {
    private snapshot;
    private readonly listeners;
    getSnapshot: () => AutomationPanelSnapshot;
    subscribe: (listener: () => void) => (() => void);
    open(): void;
    close(): void;
    toggle(): void;
    private setOpen;
}
