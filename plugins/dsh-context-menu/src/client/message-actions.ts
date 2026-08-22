/** Chat-message context menu: resolve the right-clicked message row against
 *  the runtime conversation snapshot (session face) and compose the menu.
 *  Node data supplies the clean raw text / markdown; the DOM supplies the
 *  rendered fallback for kinds without raw text (tool cards, commands). */

import type { ClientContext, ChatNodeLike, SessionFaceLike } from './contracts.js'
import { contextMenu, copyToClipboard, showToast, type MenuEntry } from './menu.js'
import { quoteIntoComposer } from './composer.js'
import type { Translate } from './contracts.js'

interface TextBlock { type?: string; text?: string }
interface AssistantTextBlock { kind?: string; text?: string }
interface UserLikeData { content?: readonly TextBlock[] }
interface AssistantLikeData {
  status?: string
  blocks?: readonly AssistantTextBlock[]
  closing?: { finalNode?: { seq?: number } } | null
  branchUnavailable?: boolean
}

export interface MessageInfo {
  kind: string
  key: string
  anchorSeq?: number
  nodeId?: string
  /** Raw text source (user/steering plain text, assistant markdown source). */
  rawText?: string
  /** Rendered DOM text (buttons and the actions strip stripped). */
  renderedText: string
  /** Whether a fork can anchor at this row. */
  branchable: boolean
  branchSeq?: number
}

function textFromUserData(data: unknown): string {
  const content = (data as UserLikeData | undefined)?.content
  if (content === undefined) return ''
  return content
    .filter(block => block?.type === 'text' && typeof block.text === 'string')
    .map(block => block.text as string)
    .join('\n')
}

function textFromAssistantData(data: unknown): string {
  const blocks = (data as AssistantLikeData | undefined)?.blocks
  if (blocks === undefined) return ''
  return blocks
    .filter(block => block?.kind === 'text' && typeof block.text === 'string')
    .map(block => block.text as string)
    .join('\n\n')
}

/** Clone the row and strip buttons plus the actions strip (whose hashed CSS
 *  class always contains "actions"), so the copy is the message, not the
 *  clock / copy / branch chrome. */
function renderedText(row: HTMLElement): string {
  const clone = row.cloneNode(true) as HTMLElement
  for (const button of clone.querySelectorAll('button')) button.remove()
  for (const el of clone.querySelectorAll<HTMLElement>('[class*="actions"]')) el.remove()
  return (clone.textContent ?? '').replace(/\s+/g, ' ').trim()
}

function branchSeqOf(node: ChatNodeLike, kind: string): number | undefined {
  if (kind === 'turn-tail') {
    const closing = (node.data as AssistantLikeData | undefined)?.closing
    return closing?.finalNode?.seq
  }
  return node.anchorSeq
}

/** Resolve the message behind a `[data-chat-anchor-key]` row. */
export function resolveMessage(
  ctx: ClientContext,
  sessionId: string | undefined,
  row: HTMLElement,
): MessageInfo {
  const key = row.dataset.chatAnchorKey ?? ''
  const kind = row.dataset.chatFlowKind ?? 'unknown'
  let node: ChatNodeLike | undefined
  if (sessionId !== undefined && key !== '') {
    const scoped = ctx.sessions.scope(sessionId)
    const face: SessionFaceLike | undefined = ctx.sessions.sessionOf(scoped)
    node = face?.getSnapshot().chat?.nodes?.get(key)
  }
  const data = node?.data
  let rawText: string | undefined
  switch (kind) {
    case 'user':
    case 'steering': {
      const text = textFromUserData(data)
      rawText = text === '' ? undefined : text
      break
    }
    case 'assistant': {
      const text = textFromAssistantData(data)
      rawText = text === '' ? undefined : text
      break
    }
    default:
      rawText = undefined
  }
  const branchSeq = node === undefined ? undefined : branchSeqOf(node, kind)
  const running = kind === 'assistant' && (data as AssistantLikeData | undefined)?.status === 'running'
  const branchBlocked = kind === 'turn-tail' && (data as AssistantLikeData | undefined)?.branchUnavailable === true
  const branchable = branchSeq !== undefined && !running && !branchBlocked && kind !== 'steering'
  const info: MessageInfo = {
    kind,
    key,
    renderedText: renderedText(row),
    branchable,
  }
  if (rawText !== undefined) info.rawText = rawText
  if (node?.anchorSeq !== undefined) info.anchorSeq = node.anchorSeq
  if (node?.id !== undefined) info.nodeId = node.id
  if (branchSeq !== undefined) info.branchSeq = branchSeq
  return info
}

async function forkFrom(ctx: ClientContext, t: Translate, sessionId: string, atSeq: number): Promise<void> {
  try {
    const childId = await ctx.sessions.fork({ sessionId, atSeq, increaseTitle: true })
    ctx.sessions.open(childId)
  } catch {
    showToast(t('toast.forkFailed'))
  }
}

/** Compose and open the message menu. */
export function openMessageMenu(
  ctx: ClientContext,
  t: Translate,
  row: HTMLElement,
  x: number,
  y: number,
): void {
  const info = resolveMessage(ctx, ctx.sessions.list.getSnapshot().current, row)
  const entries: MenuEntry[] = []

  const copyRendered = {
    label: t('menu.copyText'),
    icon: 'copy' as const,
    onSelect: () => {
      void copyToClipboard(info.renderedText).then(ok => {
        if (ok) showToast(t('toast.copied'))
      })
    },
  }

  const raw = info.rawText
  if (info.kind === 'user' || info.kind === 'steering') {
    if (raw !== undefined) {
      entries.push({
        label: t('menu.copyText'),
        icon: 'copy',
        onSelect: () => {
          void copyToClipboard(raw).then(ok => { if (ok) showToast(t('toast.copied')) })
        },
      })
    } else {
      entries.push(copyRendered)
    }
    if (raw !== undefined) {
      entries.push({
        label: t('menu.quote'),
        icon: 'quote',
        onSelect: () => {
          void quoteIntoComposer(raw).then(result => {
            if (result === 'inserted') showToast(t('toast.quoteInserted'))
            else if (result === 'copied') showToast(t('toast.quoteCopied'))
          })
        },
      })
    }
  } else if (info.kind === 'assistant') {
    entries.push(copyRendered)
    if (raw !== undefined) {
      entries.push({
        label: t('menu.copyMarkdown'),
        icon: 'markdown',
        onSelect: () => {
          void copyToClipboard(raw).then(ok => { if (ok) showToast(t('toast.copied')) })
        },
      })
      entries.push({
        label: t('menu.quote'),
        icon: 'quote',
        onSelect: () => {
          void quoteIntoComposer(raw).then(result => {
            if (result === 'inserted') showToast(t('toast.quoteInserted'))
            else if (result === 'copied') showToast(t('toast.quoteCopied'))
          })
        },
      })
    }
  } else {
    entries.push(copyRendered)
  }

  const sessionId = ctx.sessions.list.getSnapshot().current
  if (info.branchable && sessionId !== undefined && info.branchSeq !== undefined) {
    const branchSeq = info.branchSeq
    entries.push({ separator: true })
    entries.push({
      label: t('menu.branch'),
      icon: 'branch',
      onSelect: () => { void forkFrom(ctx, t, sessionId, branchSeq) },
    })
  }

  entries.push({ separator: true })
  const idLabel = info.anchorSeq === undefined
    ? `${info.key}`
    : `${info.key} · #${info.anchorSeq}`
  entries.push({
    label: t('menu.copyId'),
    icon: 'id',
    onSelect: () => {
      void copyToClipboard(idLabel).then(ok => { if (ok) showToast(t('toast.idCopied')) })
    },
  })

  contextMenu.open(x, y, entries)
}
