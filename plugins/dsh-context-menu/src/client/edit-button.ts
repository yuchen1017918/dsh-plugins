/** "修改" button under user-sent messages, styled after the official
 *  MessageIconActions copy button (same hashed action class, aria-label, and
 *  the official IconEditOutline16 pencil glyph).
 *
 *  v4 semantics — editing happens IN THIS SESSION, inside the message bubble
 *  (no fork, no new session): the bubble swaps to an inline edit box with
 *  取消 / 发送 buttons, ←/→ arrows that browse the message's own versions
 *  (v1 = original, vN = latest), and an edit counter (已修改 n 次). Sending
 *  appends the edited text as a new user message through the official scoped
 *  `conversation.send` verb — the transcript is append-only on the host, so a
 *  new message is the only honest rewrite; the original row keeps a small
 *  counter badge. Version history lives in localStorage keyed by
 *  session+message (per-browser). */

import type { ClientContext, ConversationServiceLike, Translate } from './contracts.js'
import { resolveMessage } from './message-actions.js'
import { createMenuIcon, showToast } from './menu.js'

/** Markers proving our injected chrome already exists on a row. */
const EDIT_FLAG = 'data-dsh-edit-btn'
const EDITBOX_FLAG = 'data-dsh-editbox'
const BADGE_FLAG = 'data-dsh-edit-badge'
const USER_ROW_SELECTOR = '[data-chat-anchor-key][data-chat-flow-kind="user"]'
const STORAGE_KEY = 'dsh-context-menu:edits'
const MAX_VERSIONS = 20

/** Official IconEditOutline16 path (fill=currentColor). */
const EDIT_ICON_PATH = 'M9.94076 1.34942C10.7047 0.90231 11.6503 0.902415 12.4143 1.34942C12.7061 1.52015 12.9688 1.79118 13.3104 2.13284C13.6521 2.47448 13.9231 2.73721 14.0939 3.02894C14.5408 3.79294 14.5409 4.73856 14.0939 5.50251C13.9231 5.79415 13.652 6.05704 13.3104 6.39861L6.65932 13.0497C6.28068 13.4284 6.00695 13.7108 5.66543 13.9097C5.32391 14.1085 4.94315 14.2074 4.42705 14.3498L3.24394 14.6761C2.77527 14.8054 2.34538 14.9262 2.00131 14.9684C1.65196 15.0112 1.17964 15.0013 0.810764 14.6325C0.441921 14.2637 0.432107 13.7913 0.47486 13.442C0.517035 13.0979 0.6379 12.668 0.767181 12.1993L1.09352 11.0162C1.23588 10.5001 1.33481 10.1193 1.5336 9.77784C1.7325 9.43632 2.0149 9.1626 2.39355 8.78395L9.04466 2.13284C9.38625 1.79126 9.64911 1.52016 9.94076 1.34942ZM15.5427 14.8398H7.55223L8.96707 13.425H15.5427V14.8398ZM3.39382 9.78422C2.965 10.213 2.84244 10.3436 2.75709 10.49C2.67183 10.6366 2.61862 10.8079 2.45733 11.3925L2.13099 12.5756C2.00183 13.0439 1.92194 13.3419 1.88863 13.5536C2.10041 13.5204 2.39872 13.4416 2.86764 13.3123L4.05075 12.9859C4.63544 12.8246 4.80669 12.7715 4.95323 12.6862C5.09968 12.6008 5.23022 12.4783 5.65905 12.0494L10.721 6.98644L8.45577 4.72121L3.39382 9.78422ZM11.7 2.57079C11.3774 2.38198 10.9777 2.38198 10.6551 2.57079C10.5602 2.62647 10.4487 2.72931 10.0449 3.13311L9.45604 3.72094L11.7213 5.98617L12.3102 5.39833C12.7139 4.99457 12.8168 4.88307 12.8725 4.78818C13.0613 4.46561 13.0612 4.06585 12.8725 3.74326C12.8169 3.64827 12.7146 3.53752 12.3102 3.13311C11.9057 2.72863 11.795 2.6264 11.7 2.57079Z'

/** Per-message edit state (survives React re-renders and session switches). */
interface EditState {
  sessionId: string
  key: string
  /** v0 = original text, vN = each sent edit. */
  versions: string[]
  /** Version currently shown in the textarea. */
  index: number
  /** Live textarea content (may diverge from the shown version). */
  draft: string
  open: boolean
}

type StoredVersions = Record<string, string[]>

class EditStateStore {
  private readonly states = new Map<string, EditState>()
  private storageCache: StoredVersions | null = null

  /** Map key: session + node key (node keys are only unique per session). */
  private static mapKey(sessionId: string, key: string): string {
    return `${sessionId}|${key}`
  }

  private loadStorage(): StoredVersions {
    if (this.storageCache !== null) return this.storageCache
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw === null) return {}
      const parsed = JSON.parse(raw) as StoredVersions
      return parsed !== null && typeof parsed === 'object' ? parsed : {}
    } catch {
      return {}
    }
  }

  get(sessionId: string, key: string, original: string): EditState {
    const mapKey = EditStateStore.mapKey(sessionId, key)
    const existing = this.states.get(mapKey)
    if (existing !== undefined) return existing
    const stored = this.loadStorage()[mapKey]
    const versions = Array.isArray(stored) && stored.length > 0 ? stored.slice(0, MAX_VERSIONS) : [original]
    const state: EditState = {
      sessionId,
      key,
      versions,
      index: versions.length - 1,
      draft: versions[versions.length - 1] ?? original,
      open: false,
    }
    this.states.set(mapKey, state)
    return state
  }

  /** Persist versions after a successful edit-send. */
  persist(state: EditState): void {
    try {
      const stored = this.loadStorage()
      stored[EditStateStore.mapKey(state.sessionId, state.key)] = state.versions.slice(-MAX_VERSIONS)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stored))
    } catch {
      /* storage unavailable: in-memory only */
    }
  }

  closeAllExcept(sessionId: string, key: string): void {
    const keep = EditStateStore.mapKey(sessionId, key)
    for (const [mapKey, state] of this.states) {
      if (mapKey !== keep) state.open = false
    }
  }
}

const states = new EditStateStore()

// ---- DOM builders ----

function editBox(
  state: EditState,
  t: Translate,
  onSend: (state: EditState) => void,
  onCancel: (state: EditState) => void,
): HTMLElement {
  const box = document.createElement('div')
  box.className = 'dsh-editbox'
  box.setAttribute(EDITBOX_FLAG, '')

  const head = document.createElement('div')
  head.className = 'dsh-editbox-head'

  const prevBtn = document.createElement('button')
  prevBtn.type = 'button'
  prevBtn.className = 'dsh-editbox-arrow'
  prevBtn.title = t('edit.prev')
  prevBtn.setAttribute('aria-label', t('edit.prev'))
  prevBtn.append(createMenuIcon('chevron-left', 14))

  const nextBtn = document.createElement('button')
  nextBtn.type = 'button'
  nextBtn.className = 'dsh-editbox-arrow'
  nextBtn.title = t('edit.next')
  nextBtn.setAttribute('aria-label', t('edit.next'))
  nextBtn.append(createMenuIcon('chevron-right', 14))

  const meta = document.createElement('span')
  meta.className = 'dsh-editbox-meta'

  head.append(prevBtn, nextBtn, meta)

  const input = document.createElement('textarea')
  input.className = 'dsh-editbox-input'
  input.rows = 4
  input.value = state.draft
  input.setAttribute('aria-label', t('msg.edit'))
  input.addEventListener('input', () => { state.draft = input.value })

  const foot = document.createElement('div')
  foot.className = 'dsh-editbox-foot'
  const cancelBtn = document.createElement('button')
  cancelBtn.type = 'button'
  cancelBtn.className = 'dsh-editbox-btn'
  cancelBtn.textContent = t('edit.cancel')
  cancelBtn.addEventListener('click', (e) => { e.stopPropagation(); onCancel(state) })
  const sendBtn = document.createElement('button')
  sendBtn.type = 'button'
  sendBtn.className = 'dsh-editbox-btn dsh-editbox-btn-primary'
  sendBtn.textContent = t('edit.send')
  sendBtn.addEventListener('click', (e) => { e.stopPropagation(); onSend(state) })
  foot.append(cancelBtn, sendBtn)

  const refresh = (): void => {
    const count = state.versions.length - 1
    meta.textContent = count > 0
      ? `${t('edit.count', { count })} · v${state.index + 1}/${state.versions.length}`
      : `v${state.index + 1}/${state.versions.length}`
    prevBtn.disabled = state.index <= 0
    nextBtn.disabled = state.index >= state.versions.length - 1
  }
  prevBtn.addEventListener('click', (e) => {
    e.stopPropagation()
    if (state.index <= 0) return
    state.index -= 1
    state.draft = state.versions[state.index] ?? state.draft
    input.value = state.draft
    refresh()
  })
  nextBtn.addEventListener('click', (e) => {
    e.stopPropagation()
    if (state.index >= state.versions.length - 1) return
    state.index += 1
    state.draft = state.versions[state.index] ?? state.draft
    input.value = state.draft
    refresh()
  })
  // Enter sends; Shift+Enter inserts a newline.
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault()
      onSend(state)
    }
  })

  refresh()
  box.append(head, input, foot)
  return box
}

function editCountBadge(t: Translate, count: number): HTMLElement {
  const badge = document.createElement('span')
  badge.className = 'dsh-editcount'
  badge.setAttribute(BADGE_FLAG, '')
  badge.textContent = t('edit.count', { count })
  return badge
}

function editButton(t: Translate, onSelect: () => void): HTMLButtonElement {
  const button = document.createElement('button')
  button.type = 'button'
  const label = t('msg.edit')
  button.setAttribute('aria-label', label)
  button.title = label
  button.setAttribute(EDIT_FLAG, '')
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('width', '16')
  svg.setAttribute('height', '16')
  svg.setAttribute('viewBox', '0 0 16 16')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', EDIT_ICON_PATH)
  path.setAttribute('fill', 'currentColor')
  svg.append(path)
  button.append(svg)
  button.addEventListener('click', (e) => {
    e.stopPropagation()
    onSelect()
  })
  return button
}

// ---- row sync ----

/** Hide the row's original chrome while the edit box is open. */
function showEditBox(row: HTMLElement): void {
  for (const child of Array.from(row.children)) {
    if (child instanceof HTMLElement && !child.hasAttribute(EDITBOX_FLAG)) child.style.display = 'none'
  }
}

/** Remove the edit box and restore the original chrome. */
function hideEditBox(row: HTMLElement): void {
  for (const child of Array.from(row.children)) {
    if (child instanceof HTMLElement) {
      if (child.hasAttribute(EDITBOX_FLAG)) child.remove()
      else child.style.display = ''
    }
  }
}

/** Keep one user row consistent with its edit state: button, badge, box. */
function syncRow(ctx: ClientContext, row: HTMLElement, t: Translate): void {
  const key = row.dataset.chatAnchorKey
  if (key === undefined || key === '') return
  const sessionId = ctx.sessions.list.getSnapshot().current
  if (sessionId === undefined) return

  const actions = row.querySelector<HTMLElement>('[class*="actions"]')
  if (actions === null) return
  const copyButton = actions.querySelector<HTMLButtonElement>('button')
  if (copyButton === null) return

  const info = resolveMessage(ctx, sessionId, row)
  const original = info.rawText ?? info.renderedText
  const state = states.get(sessionId, key, original)

  // Edit button (official style).
  let button = actions.querySelector<HTMLButtonElement>(`[${EDIT_FLAG}]`)
  if (button === null) {
    button = editButton(t, () => {
      state.sessionId = ctx.sessions.list.getSnapshot().current ?? state.sessionId
      state.draft = state.versions[state.index] ?? state.draft
      state.open = true
      states.closeAllExcept(state.sessionId, key)
      syncRow(ctx, row, t)
    })
    button.className = copyButton.className
    copyButton.insertAdjacentElement('afterend', button)
  }

  // Edit counter badge (after the edit button; only once edited).
  const count = state.versions.length - 1
  let badge = actions.querySelector<HTMLElement>(`[${BADGE_FLAG}]`)
  if (count > 0) {
    if (badge === null) {
      badge = editCountBadge(t, count)
      button.insertAdjacentElement('afterend', badge)
    } else {
      badge.textContent = t('edit.count', { count })
    }
  } else if (badge !== null) {
    badge.remove()
  }

  // Edit box lifecycle.
  if (state.open) {
    let box = row.querySelector<HTMLElement>(`[${EDITBOX_FLAG}]`)
    if (box === null) {
      box = editBox(
        state,
        t,
        (current) => { void sendEdited(ctx, t, current) },
        (current) => { current.open = false; hideEditBox(row) },
      )
      row.append(box)
    }
    showEditBox(row)
  } else if (row.querySelector(`[${EDITBOX_FLAG}]`) !== null) {
    hideEditBox(row)
  }
}

async function sendEdited(ctx: ClientContext, t: Translate, state: EditState): Promise<void> {
  const text = state.draft.trimEnd()
  if (text.trim() === '') return
  if (text !== state.versions[state.versions.length - 1]) {
    state.versions.push(text)
    state.index = state.versions.length - 1
    states.persist(state)
  }
  state.open = false
  const row = document.querySelector<HTMLElement>(`[data-chat-anchor-key="${CSS.escape(state.key)}"]`)
  if (row !== null) {
    hideEditBox(row)
    syncRow(ctx, row, t)
  }
  try {
    const scoped = ctx.sessions.scope(state.sessionId) as { conversation: ConversationServiceLike } | undefined
    if (scoped === undefined) throw new Error('session scope unavailable')
    await scoped.conversation.send(text)
  } catch {
    showToast(t('toast.sendFailed'))
  }
}

/**
 * Mount the injected 修改 buttons + edit boxes; returns the disposer.
 * @param ctx - client root context.
 * @param t - locale translate.
 */
export function installUserMessageEditButtons(ctx: ClientContext, t: Translate): () => void {
  const strip = (): void => {
    for (const el of document.querySelectorAll(`[${EDIT_FLAG}], [${BADGE_FLAG}], [${EDITBOX_FLAG}]`)) el.remove()
  }
  strip()

  const tryInject = (row: Element): void => {
    if (row instanceof HTMLElement) syncRow(ctx, row, t)
  }
  const scan = (root: ParentNode): void => {
    for (const row of root.querySelectorAll(USER_ROW_SELECTOR)) tryInject(row)
  }

  scan(document)
  const observer = new MutationObserver(mutations => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node instanceof Element) {
          if (node.matches(USER_ROW_SELECTOR)) tryInject(node)
          scan(node)
        }
      }
      // React re-renders replace the actions strip / chrome: re-sync the row
      // (this also re-attaches an open edit box with its live draft).
      if (mutation.target instanceof Element) {
        const row = mutation.target.matches(USER_ROW_SELECTOR)
          ? mutation.target
          : mutation.target.closest(USER_ROW_SELECTOR)
        if (row !== null) tryInject(row)
      }
    }
  })
  observer.observe(document.body, { childList: true, subtree: true })

  return () => {
    observer.disconnect()
    strip()
  }
}
