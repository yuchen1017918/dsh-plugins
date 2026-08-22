/**
 * Sidebar-opened panel mounted into the conversation column, following the
 * same community convention as the Task Board / SSH / Memory System panels:
 * a root-rendered div appended to the conversation column with mutual
 * exclusion through the `dsh-panel-activate` event and the shared
 * `data-dsh-*-active` attributes on <html>.
 */

import { useSyncExternalStore } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { AutomationView } from './AutomationView.js'
import type { ClientContext, SelectorHook, Translate } from './contracts.js'
import type { AutomationClientState, AutomationRuntime } from './runtime.js'
import type { AutomationPanelController } from './workspace-controller.js'

export const AUTOMATION_VIEW_SELECTOR = '[data-dsh-automation-view]'

const CONVERSATION_COLUMN_SELECTOR = '[data-pane="conversation"], [class*="centerCol"]'
const ACTIVE_ATTR = 'data-dsh-automation-active'
const TASKBOARD_ACTIVE_ATTR = 'data-dsh-taskboard-active'
const SSH_ACTIVE_ATTR = 'data-dsh-ssh-active'
const MNEMON_ACTIVE_ATTR = 'data-dsh-mnemon-active'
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
      className="dsh-automation-sidebar-panel-close"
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

interface PanelEmptyProps {
  readonly t: Translate
  readonly onClose: () => void
}

function PanelEmpty({ t, onClose }: PanelEmptyProps): JSX.Element {
  return (
    <div className="dsh-automation-sidebar-panel">
      <div className="dsh-automation-panel-empty">
        <svg viewBox="0 0 16 16" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
          <circle cx="8" cy="8" r="5.5" />
          <path d="M8 5.5V8l2 1.5" />
        </svg>
        <p>{t('panel.noSession')}</p>
      </div>
      <PanelCloseButton t={t} onClose={onClose} />
    </div>
  )
}

interface AutomationPanelProps {
  readonly t: Translate
  readonly runtime: AutomationRuntime
  readonly sessionId: string
  readonly onClose: () => void
  readonly openSession: (runId: string, runSessionId: string) => Promise<void>
}

function AutomationPanel({ t, runtime, sessionId, onClose, openSession }: AutomationPanelProps): JSX.Element {
  const useAutomationState: SelectorHook<AutomationClientState> = (selector) => useSyncExternalStore(
    runtime.source.subscribe,
    () => selector(runtime.source.getSnapshot()),
    () => selector(runtime.source.getSnapshot()),
  )
  return (
    <div className="dsh-automation-sidebar-panel">
      <AutomationView
        sessionId={sessionId}
        t={t}
        useAutomationState={useAutomationState}
        refresh={runtime.refresh}
        createAutomation={runtime.createAutomation}
        mutateAutomation={runtime.mutateAutomation}
        runNow={runtime.runNow}
        markRunRead={runtime.markRunRead}
        openSession={openSession}
      />
      <PanelCloseButton t={t} onClose={onClose} />
    </div>
  )
}

function conversationColumn(): HTMLElement | undefined {
  return document.querySelector<HTMLElement>(CONVERSATION_COLUMN_SELECTOR) ?? undefined
}

/** Mount the panel; returns the disposer. */
export function mountAutomationPanel(
  controller: AutomationPanelController,
  ctx: ClientContext,
  t: Translate,
  createRuntime: (scope: { sessionId?: string; workspaceId?: string }) => AutomationRuntime,
): () => void {
  let root: Root | undefined
  let container: HTMLDivElement | undefined

  const resolveScope = (): { sessionId?: string; workspaceId?: string } | undefined => {
    const sessionId = ctx.sessions.current
    if (sessionId !== undefined && sessionId !== '') return { sessionId }
    const workspaces = ctx.workspaces
    if (workspaces !== undefined) {
      const recent = workspaces.recentWorkspaceId
      if (recent !== undefined && recent !== '') return { workspaceId: recent }
      try {
        const snapshot = workspaces.list?.getSnapshot()
        const first = snapshot?.items.find((item) => item.workspaceId !== undefined && item.workspaceId !== '')
        if (first !== undefined) return { workspaceId: first.workspaceId }
      } catch {
        /* the workspace list may not be ready yet */
      }
    }
    return undefined
  }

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
    container.dataset.dshAutomationView = ''
    container.className = 'dsh-automation-sidebar-panel-host'
    column.append(container)
    root = createRoot(container)
    const scope = resolveScope()
    if (scope === undefined) {
      root.render(<PanelEmpty t={t} onClose={() => { controller.close() }} />)
      return
    }
    const runtime = createRuntime(scope)
    void runtime.refresh()
    const openSession = async (runId: string, runSessionId: string): Promise<void> => {
      await runtime.openRunSession(runId, async () => {
        await ctx.sessions.refresh()
        ctx.sessions.open(runSessionId)
      })
    }
    root.render(<AutomationPanel t={t} runtime={runtime} sessionId={scope.sessionId ?? ''} onClose={() => { controller.close() }} openSession={openSession} />)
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
    // Memory System panel closes on 'ssh'/'taskboard'), then announce this
    // panel under its own detail value.
    suppressCompatibilityClose = true
    document.dispatchEvent(new CustomEvent(ACTIVATE_EVENT, { detail: 'ssh' }))
    document.dispatchEvent(new CustomEvent(ACTIVATE_EVENT, { detail: 'taskboard' }))
    suppressCompatibilityClose = false
    document.documentElement.removeAttribute(TASKBOARD_ACTIVE_ATTR)
    document.documentElement.removeAttribute(SSH_ACTIVE_ATTR)
    document.documentElement.removeAttribute(MNEMON_ACTIVE_ATTR)
    document.documentElement.setAttribute(ACTIVE_ATTR, '')
    document.dispatchEvent(new CustomEvent(ACTIVATE_EVENT, { detail: 'automation' }))
    ensure()
  }

  const onOtherPanelActivate = (event: Event): void => {
    if (suppressCompatibilityClose || !controller.getSnapshot().open) return
    const detail = (event as CustomEvent<unknown>).detail
    if (detail === 'taskboard' || detail === 'ssh') controller.close()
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
