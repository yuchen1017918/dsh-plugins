/** Framework-neutral open/close state shared by the sidebar entry and panel. */
export interface CostPanelSnapshot {
    open: boolean;
}
export declare class CostPanelController {
    private snapshot;
    private readonly listeners;
    getSnapshot: () => CostPanelSnapshot;
    subscribe: (listener: () => void) => (() => void);
    open(): void;
    close(): void;
    toggle(): void;
    private setOpen;
}
