/** Framework-neutral open/close state shared by the sidebar entry and panel. */
export interface PanelSnapshot {
    open: boolean;
}
export declare class SkillsMcpController {
    private snapshot;
    private readonly listeners;
    getSnapshot: () => PanelSnapshot;
    subscribe: (listener: () => void) => (() => void);
    open(): void;
    close(): void;
    toggle(): void;
    private setOpen;
}
