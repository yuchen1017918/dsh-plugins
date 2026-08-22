/** Framework-neutral open/close state shared by the sidebar entry and panel. */

export interface AutomationPanelSnapshot {
  open: boolean
}

export class AutomationPanelController {
  private snapshot: AutomationPanelSnapshot = { open: false }
  private readonly listeners = new Set<() => void>()

  getSnapshot = (): AutomationPanelSnapshot => this.snapshot

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  open(): void { this.setOpen(true) }
  close(): void { this.setOpen(false) }
  toggle(): void { this.setOpen(!this.snapshot.open) }

  private setOpen(open: boolean): void {
    if (this.snapshot.open === open) return
    this.snapshot = { open }
    for (const listener of [...this.listeners]) listener()
  }
}
