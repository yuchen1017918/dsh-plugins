import { CostPanelController } from './workspace-controller.js'
import { mountCostPanel } from './sidebar-panel.js'
import { mountCostSidebarEntry } from './sidebar-entry.js'
import { createCostRuntime } from './runtime.js'
import { PeakBudgetStore } from './peak-budget.js'
import { PeakDialogController } from './peak-dialog.js'
import { createPeakGate } from './peak-gate.js'
import type { ClientContext } from './contracts.js'
import { en, NS, zh } from './locales.js'
import { installStyles } from './styles.js'

export const name = 'dsh-cost-panel-client'
export const inject = ['locale', 'connection', 'sessions', 'workspaces', 'remote']

/**
 * Mount the cost & token workbench: a "Cost & usage" sidebar entry under the
 * New Session row (community panel convention, aligned with the Task Board /
 * SSH / Memory System / Scheduled Tasks entries) that toggles a fullscreen
 * panel in the conversation column. Data comes from the dsh-cost-meter
 * `remote.costMeter` Typert service (ledger + official balance).
 *
 * It also hosts the peak-hour gate: before a DeepSeek send during peak
 * pricing windows the composer path is paused with a 「是否在峰时对话」
 * dialog (否 cancels, 是 asks for a per-session budget), and reaching the
 * budget pops 「是否继续对话」 (否 cancels the in-flight turn, 是 asks for
 * a fresh budget).
 */
export function apply(ctx: ClientContext): void {
  ctx.effect(() => installStyles(), 'dsh-cost-panel: styles')
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-cost-panel: locale')
  const t = ctx.locale.bind(NS)
  const subscribeLocale = typeof ctx.locale.subscribe === 'function'
    ? (listener: () => void) => (ctx.locale.subscribe as (l: () => void) => () => void)(listener)
    : undefined
  const controller = new CostPanelController()
  const peakStore = new PeakBudgetStore()
  const peakDialog = new PeakDialogController()
  const createRuntime = () => createCostRuntime(ctx)
  const log = (message: string): void => {
    console.log('[dsh-cost-panel]', message)
  }
  ctx.effect(() => peakDialog.attach(t), 'dsh-cost-panel: peak dialog')
  ctx.effect(() => createPeakGate({ ctx, store: peakStore, dialog: peakDialog, log }).start(), 'dsh-cost-panel: peak gate')
  ctx.effect(
    () => mountCostSidebarEntry(controller, t, subscribeLocale),
    'dsh-cost-panel: sidebar entry',
  )
  ctx.effect(
    () => mountCostPanel(controller, ctx, t, createRuntime, peakStore),
    'dsh-cost-panel: sidebar panel',
  )
}
