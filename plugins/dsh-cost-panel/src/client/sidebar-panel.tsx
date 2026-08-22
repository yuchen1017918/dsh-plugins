/**
 * Sidebar-opened fullscreen panel mounted into the conversation column,
 * following the community convention shared by the Task Board / SSH / Memory
 * System / Scheduled Tasks panels: a root-rendered div appended to the
 * conversation column with mutual exclusion through `dsh-panel-activate` and
 * the shared `data-dsh-*-active` attributes on <html>.
 */

import { useSyncExternalStore } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { CostView } from './CostView.js'
import { PeakBudgetStore } from './peak-budget.js'
import type { ClientContext, CostRuntime, SelectorHook, Translate } from './contracts.js'
import type { CostClientState } from './runtime.js'
import type { PeakBudgetSnapshot } from './peak-budget.js'
import type { CostPanelController } from './workspace-controller.js'

export const COST_VIEW_SELECTOR = '[data-dsh-cost-panel-view]'

const CONVERSATION_COLUMN_SELECTOR = '[data-pane="conversation"], [class*="centerCol"]'
const ACTIVE_ATTR = 'data-dsh-cost-panel-active'
const TASKBOARD_ACTIVE_ATTR = 'data-dsh-taskboard-active'
const SSH_ACTIVE_ATTR = 'data-dsh-ssh-active'
const MNEMON_ACTIVE_ATTR = 'data-dsh-mnemon-active'
const AUTOMATION_ACTIVE_ATTR = 'data-dsh-automation-active'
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
      className="dsh-costpanel-sidebar-panel-close"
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

interface CostPanelProps {
  readonly t: Translate
  readonly runtime: CostRuntime
  readonly sessionId: string
  readonly peakStore: PeakBudgetStore
  readonly onClose: () => void
}

function CostPanel({ t, runtime, sessionId, peakStore, onClose }: CostPanelProps): JSX.Element {
  const useCostState: SelectorHook<CostClientState> = (selector) => useSyncExternalStore(
    runtime.source.subscribe,
    () => selector(runtime.source.getSnapshot()),
    () => selector(runtime.source.getSnapshot()),
  )
  const usePeakState: SelectorHook<PeakBudgetSnapshot> = (selector) => useSyncExternalStore(
    peakStore.subscribe,
    () => selector(peakStore.getSnapshot()),
    () => selector(peakStore.getSnapshot()),
  )
  return (
    <div className="dsh-costpanel-sidebar-panel">
      <CostView
        t={t}
        useCostState={useCostState}
        sessionId={sessionId}
        refresh={runtime.refresh}
        refreshBalance={runtime.refreshBalance}
        usePeakState={usePeakState}
        setPeakEnabled={(enabled) => { peakStore.setEnabled(enabled) }}
        clearBudget={(id) => { peakStore.clearBudget(id) }}
      />
      <PanelCloseButton t={t} onClose={onClose} />
    </div>
  )
}

function conversationColumn(): HTMLElement | undefined {
  return document.querySelector<HTMLElement>(CONVERSATION_COLUMN_SELECTOR) ?? undefined
}

/** Mount the panel; returns the disposer. */
export function mountCostPanel(
  controller: CostPanelController,
  ctx: ClientContext,
  t: Translate,
  createRuntime: () => CostRuntime,
  peakStore: PeakBudgetStore,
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
    container.dataset.dshCostPanelView = ''
    container.className = 'dsh-costpanel-sidebar-panel-host'
    column.append(container)
    root = createRoot(container)
    const runtime = createRuntime()
    const sessionId = ctx.sessions.current ?? ''
    void runtime.refresh()
    root.render(<CostPanel t={t} runtime={runtime} sessionId={sessionId} peakStore={peakStore} onClose={() => { controller.close() }} />)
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
    // Send the compatibility events other panels already recognize (the
    // automation panel closes on 'ssh'/'taskboard'), then announce this panel
    // under its own detail value.
    suppressCompatibilityClose = true
    document.dispatchEvent(new CustomEvent(ACTIVATE_EVENT, { detail: 'ssh' }))
    document.dispatchEvent(new CustomEvent(ACTIVATE_EVENT, { detail: 'taskboard' }))
    document.dispatchEvent(new CustomEvent(ACTIVATE_EVENT, { detail: 'automation' }))
    suppressCompatibilityClose = false
    document.documentElement.removeAttribute(TASKBOARD_ACTIVE_ATTR)
    document.documentElement.removeAttribute(SSH_ACTIVE_ATTR)
    document.documentElement.removeAttribute(MNEMON_ACTIVE_ATTR)
    document.documentElement.removeAttribute(AUTOMATION_ACTIVE_ATTR)
    document.documentElement.setAttribute(ACTIVE_ATTR, '')
    document.dispatchEvent(new CustomEvent(ACTIVATE_EVENT, { detail: 'cost-panel' }))
    ensure()
  }

  const onOtherPanelActivate = (event: Event): void => {
    if (suppressCompatibilityClose || !controller.getSnapshot().open) return
    const detail = (event as CustomEvent<unknown>).detail
    if (detail === 'taskboard' || detail === 'ssh' || detail === 'automation' || detail === 'mnemon') controller.close()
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
