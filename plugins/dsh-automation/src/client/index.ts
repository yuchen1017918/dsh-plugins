import { AutomationPanelController } from './workspace-controller.js'
import { mountAutomationPanel } from './sidebar-panel.js'
import { mountAutomationSidebarEntry } from './sidebar-entry.js'
import type { ClientContext } from './contracts.js'
import { en, NS, zh } from './locales.js'
import { createAutomationRuntime } from './runtime.js'
import { installStyles } from './styles.js'

export const name = 'dsh-automation-client'
export const inject = ['locale', 'connection', 'sessions', 'workspaces']

/**
 * Mount the Automations workbench as a sidebar panel: a "Scheduled tasks"
 * entry under the New Session row (community panel convention, aligned with
 * the Task Board / SSH / Memory System entries) that toggles the panel in
 * the conversation column. The old in-conversation view tab is retired.
 */
export function apply(ctx: ClientContext): void {
  ctx.effect(() => installStyles(), 'dsh-automation: styles')
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-automation: locale')
  const t = ctx.locale.bind(NS)
  const subscribeLocale = typeof ctx.locale.subscribe === 'function'
    ? (listener: () => void) => (ctx.locale.subscribe as (l: () => void) => () => void)(listener)
    : undefined
  const controller = new AutomationPanelController()
  const createRuntime = (scope: { sessionId?: string; workspaceId?: string }) => createAutomationRuntime(ctx.connection.rpc, scope)
  ctx.effect(
    () => mountAutomationSidebarEntry(controller, t, subscribeLocale),
    'dsh-automation: sidebar entry',
  )
  ctx.effect(
    () => mountAutomationPanel(controller, ctx, t, createRuntime),
    'dsh-automation: sidebar panel',
  )
}
