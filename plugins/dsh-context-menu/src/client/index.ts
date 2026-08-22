/** dsh-context-menu Web client: intercept `contextmenu` on chat message rows,
 *  sidebar session rows, and the blank conversation pane, and open a themed
 *  context menu. Selecting text inside the conversation pane pops up a
 *  floating 复制 / 引用 toolbar (selection-toolbar.ts). Selected text keeps
 *  the native right-click menu (copy the selection); composer and everything
 *  else keep their native menus. */

import type { ClientContext, Translate } from './contracts.js'
import { NS, en, zh } from './locales.js'
import { installStyles } from './styles.js'
import { contextMenu, copyToClipboard, showToast, type MenuEntry } from './menu.js'
import { openMessageMenu } from './message-actions.js'
import { openSessionMenu, resolveSession } from './session-actions.js'
import { installSelectionToolbar } from './selection-toolbar.js'
import { installUserMessageEditButtons } from './edit-button.js'

export const name = 'dsh-context-menu-client'
export const inject = ['sessions', 'locale', 'conversation']

function selectionContainsTarget(selection: Selection, target: Element): boolean {
  for (let i = 0; i < selection.rangeCount; i++) {
    const range = selection.getRangeAt(i)
    if (range !== null && typeof range.intersectsNode === 'function' && range.intersectsNode(target)) return true
  }
  return false
}

function currentSessionId(ctx: ClientContext): string | undefined {
  return ctx.sessions.list.getSnapshot().current
}

function openBlankMenu(ctx: ClientContext, t: Translate, sessionId: string, x: number, y: number): void {
  const entries: MenuEntry[] = [{
    label: t('menu.copySessionId'),
    icon: 'id',
    onSelect: () => {
      void copyToClipboard(sessionId).then(ok => { if (ok) showToast(t('toast.idCopied')) })
    },
  }]
  contextMenu.open(x, y, entries)
}

function onContextMenu(ctx: ClientContext, t: Translate, event: MouseEvent): void {
  const target = event.target
  if (!(target instanceof Element)) return

  // A non-collapsed selection intersecting the right-clicked element keeps
  // the native menu so the user can copy the selection.
  const selection = window.getSelection()
  if (selection !== null && !selection.isCollapsed && selectionContainsTarget(selection, target)) return

  const messageRow = target.closest<HTMLElement>('[data-chat-anchor-key]')
  if (messageRow !== null) {
    event.preventDefault()
    openMessageMenu(ctx, t, messageRow, event.clientX, event.clientY)
    return
  }

  const treeitem = target.closest<HTMLElement>('[role="treeitem"]')
  if (treeitem !== null) {
    const session = resolveSession(ctx, treeitem)
    if (session !== undefined) {
      event.preventDefault()
      openSessionMenu(ctx, t, session, event.clientX, event.clientY)
    }
    return
  }

  // Blank conversation pane (the composer keeps its native paste menu).
  if (target.closest('[data-composer-seat]') !== null) return
  const chatPane = target.closest('[data-chat-flow], [data-conversation-scroll]')
  if (chatPane !== null) {
    const sessionId = currentSessionId(ctx)
    if (sessionId !== undefined) {
      event.preventDefault()
      openBlankMenu(ctx, t, sessionId, event.clientX, event.clientY)
    }
  }
}

/**
 * Client plugin body: dictionaries, styles, and the capture-phase
 * contextmenu delegate.
 */
export function apply(ctx: ClientContext): void {
  ctx.effect(() => installStyles(), 'dsh-context-menu: styles')
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-context-menu: locale')
  const t = ctx.locale.bind(NS)
  ctx.effect(() => {
    const handler = (event: MouseEvent): void => { onContextMenu(ctx, t, event) }
    document.addEventListener('contextmenu', handler, true)
    return () => { document.removeEventListener('contextmenu', handler, true) }
  }, 'dsh-context-menu: contextmenu delegate')
  ctx.effect(() => installSelectionToolbar(t), 'dsh-context-menu: selection toolbar')
  ctx.effect(() => installUserMessageEditButtons(ctx, t), 'dsh-context-menu: user-message edit buttons')
}
