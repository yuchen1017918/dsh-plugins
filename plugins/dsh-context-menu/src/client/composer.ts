/** Quote insertion into the DSH composer.
 *  The composer is a React-controlled <textarea> inside [data-composer-seat];
 *  writing through the native value setter plus a bubbling `input` event is
 *  the standard way to make React's onChange observe the change. */

import { copyToClipboard } from './menu.js'

export type QuoteResult = 'inserted' | 'copied' | 'missing'

const QUOTE_SELECTOR = '[data-composer-seat] textarea'

function quoted(text: string): string {
  return text
    .split('\n')
    .map(line => `> ${line}`)
    .join('\n')
}

function setTextareaValue(el: HTMLTextAreaElement, value: string): void {
  const prototype = window.HTMLTextAreaElement.prototype
  const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set
  if (setter !== undefined) setter.call(el, value)
  else el.value = value
  el.dispatchEvent(new Event('input', { bubbles: true }))
}

/**
 * Insert `text` as a quoted block into the composer draft.
 * @param text - raw message text.
 * @returns `inserted` when the draft was updated, `copied` when the composer
 *   is missing (fallback: clipboard), `missing` when neither worked.
 */
export async function quoteIntoComposer(text: string): Promise<QuoteResult> {
  if (text.trim() === '') return 'missing'
  const textarea = document.querySelector<HTMLTextAreaElement>(QUOTE_SELECTOR)
  if (textarea === null || textarea.disabled || textarea.readOnly) {
    const ok = await copyToClipboard(quoted(text))
    return ok ? 'copied' : 'missing'
  }
  const current = textarea.value
  const block = quoted(text)
  const next = current === '' || current.endsWith('\n') ? current + block : `${current}\n${block}`
  setTextareaValue(textarea, next)
  textarea.focus({ preventScroll: true })
  return 'inserted'
}
