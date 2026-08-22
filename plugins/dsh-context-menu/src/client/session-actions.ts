/** Sidebar session-row context menu: match the right-clicked `[role=treeitem]`
 *  row against the session list snapshot by display title (longest match wins;
 *  no match means the row is a workspace row or a search result we do not own,
 *  so the native menu stays). Actions ride the sessions service. */

import type { ClientContext, SessionSummaryLike, Translate } from './contracts.js'
import { contextMenu, copyToClipboard, showToast, type MenuEntry } from './menu.js'

function summaries(ctx: ClientContext): SessionSummaryLike[] {
  const snapshot = ctx.sessions.list.getSnapshot()
  return Object.values(snapshot.byId ?? {})
}

/** Resolve the session behind a treeitem row, if any. */
export function resolveSession(ctx: ClientContext, row: HTMLElement): SessionSummaryLike | undefined {
  const text = (row.textContent ?? '').replace(/\s+/g, ' ').trim()
  if (text === '') return undefined
  let best: SessionSummaryLike | undefined
  let bestLength = -1
  let ties = 0
  for (const summary of summaries(ctx)) {
    const title = summary.displayTitle.trim()
    if (title === '' || !text.includes(title)) continue
    if (title.length === bestLength) ties += 1
    if (title.length > bestLength) {
      best = summary
      bestLength = title.length
      ties = 0
    }
  }
  return best !== undefined && ties === 0 ? best : undefined
}

async function forkSession(ctx: ClientContext, t: Translate, sessionId: string): Promise<void> {
  try {
    const childId = await ctx.sessions.fork({ sessionId, increaseTitle: true })
    ctx.sessions.open(childId)
  } catch {
    showToast(t('toast.forkFailed'))
  }
}

/** Compose and open the session-row menu. */
export function openSessionMenu(
  ctx: ClientContext,
  t: Translate,
  session: SessionSummaryLike,
  x: number,
  y: number,
): void {
  const snapshot = ctx.sessions.list.getSnapshot()
  const current = snapshot.current
  const entries: MenuEntry[] = []

  entries.push({
    label: t('menu.openSession'),
    icon: 'open',
    disabled: current === session.id,
    onSelect: () => { ctx.sessions.open(session.id) },
  })
  entries.push({
    label: t('menu.forkSession'),
    icon: 'branch',
    disabled: session.blank === true,
    onSelect: () => { void forkSession(ctx, t, session.id) },
  })
  entries.push({ separator: true })
  entries.push({
    label: t('menu.copySessionId'),
    icon: 'id',
    onSelect: () => {
      void copyToClipboard(session.id).then(ok => { if (ok) showToast(t('toast.idCopied')) })
    },
  })

  contextMenu.open(x, y, entries)
}
