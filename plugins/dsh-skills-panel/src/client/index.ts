import { SkillsMcpController } from './workspace-controller.js'
import { mountPanel } from './sidebar-panel.js'
import { mountPanelSidebarEntry } from './sidebar-entry.js'
import { createPanelRuntime } from './runtime.js'
import type { ClientContext } from './contracts.js'
import { en, NS, zh } from './locales.js'
import { installStyles } from './styles.js'

export const name = 'dsh-skills-panel-client'
export const inject = ['locale', 'remote', 'sessions']

/**
 * Mount the Skills & MCP workbench: a "Skills & MCP" sidebar entry under the
 * New Session row (community panel convention, aligned with the Task Board /
 * SSH / Memory System / Scheduled Tasks / Cost panel entries) that toggles a
 * fullscreen panel in the conversation column. Data comes from the
 * `remote.skillsMcpPanel` Typert service provided by this plugin's host half.
 */
export function apply(ctx: ClientContext): void {
  ctx.effect(() => installStyles(), 'dsh-skills-panel: styles')
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-skills-panel: locale')
  const t = ctx.locale.bind(NS)
  const subscribeLocale = typeof ctx.locale.subscribe === 'function'
    ? (listener: () => void) => (ctx.locale.subscribe as (l: () => void) => () => void)(listener)
    : undefined
  const controller = new SkillsMcpController()
  const createRuntime = () => createPanelRuntime(ctx)
  ctx.effect(
    () => mountPanelSidebarEntry(controller, t, subscribeLocale),
    'dsh-skills-panel: sidebar entry',
  )
  ctx.effect(
    () => mountPanel(controller, t, createRuntime),
    'dsh-skills-panel: sidebar panel',
  )
}
