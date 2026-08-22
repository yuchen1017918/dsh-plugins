/** Floating selection toolbar: when text inside the conversation pane is
 *  selected, a small "复制 / 引用" pill pops up above the selection end.
 *  Only real DOM selections inside the chat flow count (composer textarea
 *  selections are skipped); the toolbar hides on collapse, outside
 *  pointer-down, Escape, and while scrolling (it re-appears on scrollend if
 *  the selection survived). Pointer-down on the toolbar is prevented so the
 *  selection survives a button click. */

import type { Translate } from './contracts.js'
import { createMenuIcon, copyToClipboard, showToast } from './menu.js'
import { quoteIntoComposer } from './composer.js'

const CHAT_PANE_SELECTOR = '[data-chat-flow], [data-conversation-scroll]'

function elementOf(node: Node | null): Element | null {
  if (node === null) return null
  return node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement
}

/** The last selection range when it is a usable chat-pane selection. */
function usableRange(selection: Selection): Range | null {
  if (selection.isCollapsed || selection.rangeCount === 0) return null
  const range = selection.getRangeAt(selection.rangeCount - 1)
  const ancestor = elementOf(range.commonAncestorContainer)
  if (ancestor === null || ancestor.closest(CHAT_PANE_SELECTOR) === null) return null
  // Textarea/input selections expose no layout rects; keep their native UI.
  if (ancestor.closest('textarea, input') !== null) return null
  const rect = range.getBoundingClientRect()
  if (rect.width === 0 && rect.height === 0) return null
  return range
}

class SelectionToolbar {
  private root: HTMLDivElement | null = null
  private copyButton: HTMLButtonElement | null = null
  private quoteButton: HTMLButtonElement | null = null
  private visible = false

  contains(target: EventTarget | null): boolean {
    return this.root !== null && target instanceof Node && this.root.contains(target)
  }

  show(range: Range, text: string, t: Translate): void {
    this.ensureRoot(t)
    const root = this.root!
    const rect = range.getBoundingClientRect()
    const width = root.offsetWidth
    const height = root.offsetHeight
    const margin = 8
    const left = Math.max(margin, Math.min(rect.left + rect.width / 2 - width / 2, window.innerWidth - width - margin))
    let top = rect.top - height - margin
    if (top < margin) top = rect.bottom + margin
    root.style.left = `${left}px`
    root.style.top = `${top}px`
    if (!this.visible) {
      void root.offsetWidth // restart the enter transition
      root.classList.add('dsh-seltool-visible')
      this.visible = true
    }
    this.currentText = text
  }

  hide(): void {
    if (this.root === null) return
    this.root.classList.remove('dsh-seltool-visible')
    this.visible = false
    this.currentText = undefined
  }

  /** Text captured at the last show; consumed by the quote action. */
  currentText: string | undefined

  private ensureRoot(t: Translate): void {
    if (this.root !== null) return
    const root = document.createElement('div')
    root.className = 'dsh-seltool'
    root.setAttribute('role', 'toolbar')
    root.setAttribute('aria-label', 'selection actions')
    root.setAttribute('data-dsh-sel-toolbar', '')
    // Keep the selection alive when the toolbar itself is pressed.
    root.addEventListener('pointerdown', (e) => { e.preventDefault() })

    this.copyButton = this.createButton(t('sel.copy'), 'copy', () => {
      const text = this.currentText ?? window.getSelection()?.toString() ?? ''
      void copyToClipboard(text).then(ok => { if (ok) showToast(t('toast.copied')) })
    })
    this.quoteButton = this.createButton(t('sel.quote'), 'quote', () => {
      const text = this.currentText ?? window.getSelection()?.toString() ?? ''
      if (text.trim() === '') return
      void quoteIntoComposer(text).then(result => {
        if (result === 'inserted') showToast(t('toast.quoteInserted'))
        else if (result === 'copied') showToast(t('toast.quoteCopied'))
      })
      window.getSelection()?.removeAllRanges()
      this.hide()
    })
    root.append(this.copyButton, this.quoteButton)
    document.body.append(root)
    this.root = root
  }

  private createButton(label: string, icon: 'copy' | 'quote', onSelect: () => void): HTMLButtonElement {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'dsh-seltool-btn'
    const iconWrap = document.createElement('span')
    iconWrap.className = 'dsh-seltool-icon'
    iconWrap.append(createMenuIcon(icon, 14))
    const labelEl = document.createElement('span')
    labelEl.className = 'dsh-seltool-label'
    labelEl.textContent = label
    button.append(iconWrap, labelEl)
    button.addEventListener('click', (e) => {
      e.stopPropagation()
      onSelect()
    })
    return button
  }

  syncLabels(t: Translate): void {
    const copyLabel = this.copyButton?.querySelector('.dsh-seltool-label')
    if (copyLabel !== null && copyLabel !== undefined) copyLabel.textContent = t('sel.copy')
    const quoteLabel = this.quoteButton?.querySelector('.dsh-seltool-label')
    if (quoteLabel !== null && quoteLabel !== undefined) quoteLabel.textContent = t('sel.quote')
  }

  dispose(): void {
    this.root?.remove()
    this.root = null
    this.copyButton = null
    this.quoteButton = null
    this.visible = false
    this.currentText = undefined
  }
}

const toolbar = new SelectionToolbar()

/**
 * Mount the selection listener set; returns the disposer.
 * @param t - locale translate for the toolbar labels.
 */
export function installSelectionToolbar(t: Translate): () => void {
  const evaluate = (): void => {
    const selection = window.getSelection()
    if (selection === null) {
      toolbar.hide()
      return
    }
    const range = usableRange(selection)
    if (range === null) {
      toolbar.hide()
      return
    }
    const text = selection.toString()
    if (text.trim() === '') {
      toolbar.hide()
      return
    }
    toolbar.show(range, text, t)
  }

  const onSelectionChange = (): void => { evaluate() }
  const onPointerDown = (e: PointerEvent): void => {
    if (toolbar.contains(e.target)) return
    toolbar.hide()
  }
  const onKeyDown = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') toolbar.hide()
  }
  const onScroll = (): void => { toolbar.hide() }
  const onScrollEnd = (): void => { evaluate() }

  document.addEventListener('selectionchange', onSelectionChange)
  document.addEventListener('pointerdown', onPointerDown, true)
  document.addEventListener('keydown', onKeyDown, true)
  window.addEventListener('scroll', onScroll, true)
  window.addEventListener('scrollend', onScrollEnd)

  return () => {
    document.removeEventListener('selectionchange', onSelectionChange)
    document.removeEventListener('pointerdown', onPointerDown, true)
    document.removeEventListener('keydown', onKeyDown, true)
    window.removeEventListener('scroll', onScroll, true)
    window.removeEventListener('scrollend', onScrollEnd)
    toolbar.dispose()
  }
}
