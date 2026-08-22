/**
 * Sidebar-opened fullscreen panel mounted into the conversation column,
 * following the community convention shared by the Task Board / SSH / Memory
 * System / Scheduled Tasks / Cost panel: a root-rendered div appended to the
 * conversation column with mutual exclusion through `dsh-panel-activate` and
 * the shared `data-dsh-*-active` attributes on <html>.
 *
 * Exclusion protocol (compatible with the panels already installed):
 *  - opening broadcasts detail 'taskboard'/'ssh'/'automation'/'mnemon' (the
 *    details the cost panel listens to), then announces 'skills-panel';
 *  - this panel closes on 'taskboard'/'ssh'/'automation'/'mnemon'/'cost-panel',
 *    so opening the cost panel (which announces 'cost-panel') closes this one.
 */

import { useSyncExternalStore } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { PanelView } from './PanelView.js'
import type { ClientContext, PanelRuntime, SelectorHook, Translate } from './contracts.js'
import type { PanelClientState } from './runtime.js'
import type { SkillsMcpController } from './workspace-controller.js'

export const PANEL_VIEW_SELECTOR = '[data-dsh-skills-panel-view]'

const CONVERSATION_COLUMN_SELECTOR = '[data-pane="conversation"], [class*="centerCol"]'
const ACTIVE_ATTR = 'data-dsh-skills-panel-active'
const TASKBOARD_ACTIVE_ATTR = 'data-dsh-taskboard-active'
const SSH_ACTIVE_ATTR = 'data-dsh-ssh-active'
const MNEMON_ACTIVE_ATTR = 'data-dsh-mnemon-active'
const AUTOMATION_ACTIVE_ATTR = 'data-dsh-automation-active'
const COST_ACTIVE_ATTR = 'data-dsh-cost-panel-active'
const ACTIVATE_EVENT = 'dsh-panel-activate'
const SIDEBAR_CONTEXT_SELECTOR = '[class*="sessionRow"], [class*="projectRow"], [class*="searchResultRow"], [class*="searchResultWorkspace"], [class*="newSession"]'

interface PanelCloseButtonProps {
  readonly t: Translate
  readonly onClose: () => void
}

function PanelCloseButton({ t, onClose }: PanelCloseButtonProps): JSX.Element {
  return (
    <button
      type="button"
      className="dsh-skillspanel-sidebar-panel-close"
      aria-label={t('panel.close')}
      title={t('panel.close')}
      onClick={onClose}
    >
      <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
        <path d="M4 4l8 8M12 4l-8 8" />
      </svg>
    </button>
  )
}

interface PanelProps {
  readonly t: Translate
  readonly runtime: PanelRuntime
  readonly onClose: () => void
}

function Panel({ t, runtime, onClose }: PanelProps): JSX.Element {
  const usePanelState: SelectorHook<PanelClientState> = (selector) => useSyncExternalStore(
    runtime.source.subscribe,
    () => selector(runtime.source.getSnapshot()),
    () => selector(runtime.source.getSnapshot()),
  )
  return (
    <div className="dsh-skillspanel-sidebar-panel">
      <PanelView
        t={t}
        usePanelState={usePanelState}
        refresh={runtime.refresh}
        setSkillEnabled={runtime.setSkillEnabled}
        setMcpEnabled={runtime.setMcpEnabled}
      />
      <PanelCloseButton t={t} onClose={onClose} />
    </div>
  )
}

function conversationColumn(): HTMLElement | undefined {
  return document.querySelector<HTMLElement>(CONVERSATION_COLUMN_SELECTOR) ?? undefined
}

/** Mount the panel; returns the disposer. */
export function mountPanel(
  controller: SkillsMcpController,
  t: Translate,
  createRuntime: () => PanelRuntime,
): () => void {
  let root: Root | undefined
  let container: HTMLDivElement | undefined
  let columnPositionRestore: { column: HTMLElement; position: string } | undefined

  const ensure = (): void => {
    if (container !== undefined && container.isConnected) return
    if (container !== undefined) {
      root?.unmount()
      root = undefined
      container = undefined
    }
    if (!controller.getSnapshot().open) return
    const column = conversationColumn()
    if (column === undefined) return
    // The panel host is absolutely positioned over the conversation column.
    // Anchor it to that column so it can never cover the sidebar (and its
    // entry buttons) when the column is not a positioning context.
    if (getComputedStyle(column).position === 'static') {
      column.style.position = 'relative'
      columnPositionRestore = { column, position: '' }
    }
    container = document.createElement('div')
    container.dataset.dshSkillsPanelView = ''
    container.className = 'dsh-skillspanel-sidebar-panel-host'
    column.append(container)
    root = createRoot(container)
    const runtime = createRuntime()
    void runtime.refresh()
    root.render(<Panel t={t} runtime={runtime} onClose={() => { controller.close() }} />)
  }

  const waitObserver = new MutationObserver(ensure)
  waitObserver.observe(document.body, { childList: true, subtree: true })

  let suppressCompatibilityClose = false
  const applyActive = (): void => {
    if (!controller.getSnapshot().open) {
      document.documentElement.removeAttribute(ACTIVE_ATTR)
      // Closing unmounts the panel outright: unlike the Memory System panel
      // (CSS-hidden by attribute), this panel owns its container lifecycle.
      if (container !== undefined) {
        root?.unmount()
        root = undefined
        container.remove()
        container = undefined
      }
      if (columnPositionRestore !== undefined) {
        columnPositionRestore.column.style.position = columnPositionRestore.position
        columnPositionRestore = undefined
      }
      return
    }
    // Send the compatibility events other panels already recognize (the cost
    // panel closes on 'ssh'/'taskboard'/'automation'/'mnemon'), then announce
    // this panel under its own detail value.
    suppressCompatibilityClose = true
    document.dispatchEvent(new CustomEvent(ACTIVATE_EVENT, { detail: 'ssh' }))
    document.dispatchEvent(new CustomEvent(ACTIVATE_EVENT, { detail: 'taskboard' }))
    document.dispatchEvent(new CustomEvent(ACTIVATE_EVENT, { detail: 'automation' }))
    document.dispatchEvent(new CustomEvent(ACTIVATE_EVENT, { detail: 'mnemon' }))
    suppressCompatibilityClose = false
    document.documentElement.removeAttribute(TASKBOARD_ACTIVE_ATTR)
    document.documentElement.removeAttribute(SSH_ACTIVE_ATTR)
    document.documentElement.removeAttribute(MNEMON_ACTIVE_ATTR)
    document.documentElement.removeAttribute(AUTOMATION_ACTIVE_ATTR)
    document.documentElement.removeAttribute(COST_ACTIVE_ATTR)
    document.documentElement.setAttribute(ACTIVE_ATTR, '')
    document.dispatchEvent(new CustomEvent(ACTIVATE_EVENT, { detail: 'skills-panel' }))
    ensure()
  }

  const onOtherPanelActivate = (event: Event): void => {
    if (suppressCompatibilityClose || !controller.getSnapshot().open) return
    const detail = (event as CustomEvent<unknown>).detail
    if (detail === 'taskboard' || detail === 'ssh' || detail === 'automation' || detail === 'mnemon' || detail === 'cost-panel') controller.close()
  }

  const onSidebarContextClick = (event: MouseEvent): void => {
    if (!controller.getSnapshot().open) return
    const target = event.target
    if (target instanceof Element && target.closest(SIDEBAR_CONTEXT_SELECTOR) !== null) controller.close()
  }

  const unsubscribe = controller.subscribe(applyActive)
  document.addEventListener('click', onSidebarContextClick, true)
  document.addEventListener(ACTIVATE_EVENT, onOtherPanelActivate)
  applyActive()

  return () => {
    unsubscribe()
    document.removeEventListener('click', onSidebarContextClick, true)
    document.removeEventListener(ACTIVATE_EVENT, onOtherPanelActivate)
    waitObserver.disconnect()
    document.documentElement.removeAttribute(ACTIVE_ATTR)
    root?.unmount()
    container?.remove()
    if (columnPositionRestore !== undefined) {
      columnPositionRestore.column.style.position = columnPositionRestore.position
      columnPositionRestore = undefined
    }
  }
}
