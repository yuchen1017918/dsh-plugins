/**
 * DOM-injected sidebar entry under the New Session row, following the
 * community panel convention shared by the Task Board / SSH / Memory System /
 * Scheduled Tasks / Cost panel entries (data-dsh-*-entry family,
 * self-healing MutationObserver, aligned insertion order). The DSH sidebar
 * exposes no official slot between the New Session button and the session
 * list, so this matches the established third-party pattern instead of
 * forking the shell.
 */

import type { Translate } from './contracts.js'
import type { SkillsMcpController } from './workspace-controller.js'

export const PANEL_ENTRY_SELECTOR = '[data-dsh-skills-panel-entry]'

const FAMILY_SELECTOR = '[data-dsh-taskboard-entry], [data-dsh-ssh-entry], [data-dsh-mnemon-entry], [data-dsh-automation-entry], [data-dsh-cost-panel-entry], [data-dsh-skills-panel-entry]'

function sidebarRoot(): HTMLElement | undefined {
  const column = document.querySelector<HTMLElement>('[data-pane="sidebar"], [class*="sidebarCol"]')
  if (column === null) return undefined
  return column.querySelector<HTMLElement>('[class*="logoRow"]')?.parentElement
    ?? (column.firstElementChild as HTMLElement | undefined)
}

function newSessionButton(root: HTMLElement): HTMLButtonElement | undefined {
  const nested = root.querySelector<HTMLButtonElement>('button[class*="newSession"]')
  if (nested !== null) return nested
  for (const child of root.children) {
    if (child.tagName === 'BUTTON') return child as HTMLButtonElement
  }
  return undefined
}

function createToggleIcon(): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg'
  const icon = document.createElementNS(ns, 'svg')
  const attrs: Record<string, string> = {
    viewBox: '0 0 16 16', width: '14', height: '14', fill: 'none',
    stroke: 'currentColor', 'stroke-width': '1.3', 'stroke-linecap': 'round',
    'stroke-linejoin': 'round', 'aria-hidden': 'true',
  }
  for (const [key, value] of Object.entries(attrs)) icon.setAttribute(key, value)
  // A switch rail with the knob pushed to the "on" side: reads as toggleable
  // while staying legible at 14px.
  const rail = document.createElementNS(ns, 'rect')
  rail.setAttribute('x', '1.5')
  rail.setAttribute('y', '4.5')
  rail.setAttribute('width', '13')
  rail.setAttribute('height', '7')
  rail.setAttribute('rx', '3.5')
  const knob = document.createElementNS(ns, 'circle')
  knob.setAttribute('cx', '11')
  knob.setAttribute('cy', '8')
  knob.setAttribute('r', '2.4')
  knob.setAttribute('fill', 'currentColor')
  knob.setAttribute('stroke', 'none')
  icon.append(rail, knob)
  return icon
}

function createEntry(controller: SkillsMcpController, t: Translate): { entry: HTMLButtonElement; label: HTMLSpanElement } {
  const entry = document.createElement('button')
  entry.type = 'button'
  entry.dataset.dshSkillsPanelEntry = ''
  entry.className = 'dsh-skillspanel-sidebar-entry'
  const icon = document.createElement('span')
  icon.className = 'dsh-skillspanel-sidebar-entry-icon'
  icon.append(createToggleIcon())
  const label = document.createElement('span')
  label.className = 'dsh-skillspanel-sidebar-entry-label'
  entry.append(icon, label)
  entry.addEventListener('click', () => { controller.toggle() })
  return { entry, label }
}

function placeEntry(root: HTMLElement, entry: HTMLButtonElement): boolean {
  const button = newSessionButton(root)
  if (button === undefined) return false
  if (entry.parentElement === root) return true
  const row = button.closest('[class*="logoRow"]')
  const base = row !== null && row.parentElement === root ? row : button
  const family = Array.from(root.children).filter(
    (element): element is HTMLElement => element instanceof HTMLElement && element.matches(FAMILY_SELECTOR),
  )
  const anchor = family.at(-1)?.nextElementSibling ?? base.nextElementSibling
  root.insertBefore(entry, anchor)
  return true
}

/** Mount the sidebar entry; returns the disposer (safe to call at cleanup). */
export function mountPanelSidebarEntry(
  controller: SkillsMcpController,
  t: Translate,
  subscribeLocale?: (listener: () => void) => () => void,
): () => void {
  const { entry, label } = createEntry(controller, t)
  let root: HTMLElement | undefined
  let placed = false

  const syncLabel = (): void => {
    const text = t('sidebar.entry')
    if (entry.getAttribute('aria-label') !== text) entry.setAttribute('aria-label', text)
    if (entry.title !== text) entry.title = text
    if (label.textContent !== text) label.textContent = text
  }

  const rootObserver = new MutationObserver(() => {
    if (root === undefined || !root.isConnected) {
      placed = false
      tryPlace()
      return
    }
    if (!root.contains(entry)) placed = placeEntry(root, entry)
  })

  const tryPlace = (): void => {
    syncLabel()
    if (root !== undefined && !root.isConnected) {
      rootObserver.disconnect()
      root = undefined
      placed = false
    }
    if (placed && document.body.contains(entry)) return
    if (placed) {
      rootObserver.disconnect()
      root = undefined
      placed = false
    }
    root ??= sidebarRoot()
    if (root === undefined) return
    placed = placeEntry(root, entry)
    if (placed) rootObserver.observe(root, { childList: true, subtree: true })
  }

  const waitObserver = new MutationObserver(tryPlace)
  waitObserver.observe(document.body, { childList: true, subtree: true })

  const syncActive = (): void => {
    if (controller.getSnapshot().open) entry.dataset.active = 'true'
    else delete entry.dataset.active
  }
  const unsubscribe = controller.subscribe(syncActive)
  const unsubscribeLocale = subscribeLocale?.(syncLabel) ?? (() => {})
  syncActive()
  tryPlace()

  return () => {
    waitObserver.disconnect()
    rootObserver.disconnect()
    unsubscribe()
    unsubscribeLocale()
    entry.remove()
  }
}
