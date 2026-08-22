/** dsh-greeting Web client: a time-of-day greeting and recommended-prompt
 *  chips on the new-conversation hero (`[data-phase='hero']`).
 *
 *  The hero is a React-owned flex column (glow svg → headline → workspace
 *  row → input bar) under `[data-composer-seat]`. The official hero slots
 *  are single-kind and already taken, so this plugin injects two DOM blocks
 *  — greeting after the headline, chips before the input bar — and a
 *  MutationObserver keeps them in place (React may drop foreign nodes on
 *  re-render; the observer re-injects and removes them when the phase
 *  leaves hero).
 *
 *  Chip click writes the draft through the authoritative input shell
 *  (`conversation.input.shell(id).setDraft`); on a cold no-session start it
 *  first starts a blank session via `workspaces.startSession()` (the same
 *  flow as the sidebar New Session button) and lands the draft once the
 *  session opens. With no workspace at all it falls back to a raw textarea
 *  fill. */

import type { ClientContext } from './contracts.js'
import { installStyles } from './styles.js'

export const name = 'dsh-greeting-client'
export const inject = ['sessions', 'conversation', 'workspaces']

/** Recommended prompts shown as chips. Product copy is Chinese. */
const PROMPTS: readonly string[] = [
  '用 Python 写一个批量重命名文件的脚本',
  '用通俗的比喻解释 Transformer 的注意力机制',
  '帮我写一份周报：总结本周进展与下周计划',
  '帮我制定一个 30 天学习计划，每天投入 1 小时',
  '对比两个方案的优缺点，帮我做决策',
  '帮我润色一封邮件，语气更专业',
]

/** Greeting word for the local hour. */
function greetingFor(now: Date): string {
  const hour = now.getHours()
  if (hour >= 5 && hour < 9) return '早上好'
  if (hour >= 9 && hour < 12) return '上午好'
  if (hour >= 12 && hour < 14) return '中午好'
  if (hour >= 14 && hour < 18) return '下午好'
  if (hour >= 18 && hour < 23) return '晚上好'
  return '夜深了'
}

/** The hero column, or null while not in the hero. */
interface HeroParts {
  stack: HTMLElement
}

function heroParts(): HeroParts | null {
  const seat = document.querySelector<HTMLElement>('[data-composer-seat]')
  if (seat === null) return null
  const root = seat.closest<HTMLElement>('[data-phase]')
  if (root === null || root.getAttribute('data-phase') !== 'hero') return null
  // The chain outlet anchors every render inside a display:contents wrapper
  // (data-slot), so the hero flex column is that wrapper's first child.
  const wrapper = seat.querySelector<HTMLElement>(':scope > [data-slot]')
  if (wrapper === null) return null
  const stack = wrapper.firstElementChild
  // Hero stack children: [0] glow svg (absolute), [1] headline shell,
  // [2] workspace row, [last] input bar. The glow marks the hero reliably.
  if (!(stack instanceof HTMLElement) || !(stack.firstElementChild instanceof SVGElement)) return null
  return { stack }
}

/** The input bar: the last stack child containing the composer textarea. */
function inputBarOf(stack: HTMLElement): HTMLElement | null {
  const children = Array.from(stack.children)
  for (let i = children.length - 1; i >= 0; i--) {
    const child = children[i]
    if (child instanceof HTMLElement && child.querySelector('textarea') !== null) return child
  }
  return null
}

/** The composer textarea on the hero, when present. */
function composerTextarea(): HTMLTextAreaElement | null {
  return document.querySelector<HTMLTextAreaElement>('[data-composer-seat] textarea')
}

function buildGreeting(): HTMLElement {
  const block = document.createElement('div')
  block.className = 'dsh-greet'
  block.setAttribute('data-dsh-greeting', '')
  const title = document.createElement('p')
  title.className = 'dsh-greet-title'
  title.textContent = `${greetingFor(new Date())}，今天想聊点什么？`
  const sub = document.createElement('p')
  sub.className = 'dsh-greet-sub'
  sub.textContent = '试试推荐提示词，或直接开始输入'
  block.append(title, sub)
  return block
}

function buildPrompts(ctx: ClientContext): HTMLElement {
  const block = document.createElement('div')
  block.className = 'dsh-greet-prompts'
  block.setAttribute('data-dsh-prompts', '')
  for (const prompt of PROMPTS) {
    const chip = document.createElement('button')
    chip.type = 'button'
    chip.className = 'dsh-greet-chip'
    chip.textContent = prompt
    chip.addEventListener('click', () => { onChipClick(ctx, prompt) })
    block.append(chip)
  }
  return block
}

/** Write the draft through the session shell; false when no binding exists. */
function draftByShell(ctx: ClientContext, id: string, text: string): boolean {
  try {
    ctx.conversation.input.shell(id).setDraft(text)
    return true
  } catch {
    return false
  }
}

/** Raw controlled-textarea fill (React picks the `input` event up). */
function rawFill(text: string): void {
  const area = composerTextarea()
  if (area === null) return
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set
  if (setter !== undefined) setter.call(area, text)
  else area.value = text
  area.dispatchEvent(new Event('input', { bubbles: true }))
  area.focus()
}

/** Wait until a session becomes current (startSession is fire-and-forget). */
function waitForCurrent(ctx: ClientContext, timeoutMs: number): Promise<string | undefined> {
  const list = ctx.sessions.list
  const seen = list.getSnapshot().current
  if (seen !== undefined) return Promise.resolve(seen)
  return new Promise(resolve => {
    let off: (() => void) | undefined
    const timer = window.setTimeout(() => { off?.(); resolve(undefined) }, timeoutMs)
    off = list.subscribe(() => {
      const id = list.getSnapshot().current
      if (id === undefined) return
      window.clearTimeout(timer)
      off?.()
      resolve(id)
    })
  })
}

function onChipClick(ctx: ClientContext, text: string): void {
  const current = ctx.sessions.list.getSnapshot().current
  if (current !== undefined) {
    if (!draftByShell(ctx, current, text)) rawFill(text)
    else composerTextarea()?.focus()
    return
  }
  // Cold no-session hero: open a blank session like the New Session button,
  // then land the draft once the session opens.
  ctx.workspaces.startSession()
  void waitForCurrent(ctx, 5000).then(id => {
    if (id !== undefined && draftByShell(ctx, id, text)) {
      composerTextarea()?.focus()
      return
    }
    rawFill(text)
  })
}

/** Install greeting + prompts and keep them in place until disposed. */
export function installGreeting(ctx: ClientContext): () => void {
  let greeting: HTMLElement | null = null
  let prompts: HTMLElement | null = null

  const removeOwned = (): void => {
    greeting?.remove()
    prompts?.remove()
    greeting = null
    prompts = null
  }

  const sync = (): void => {
    const parts = heroParts()
    if (parts === null) {
      removeOwned()
      return
    }
    const { stack } = parts
    const inputBar = inputBarOf(stack)
    // Rebuild whatever React dropped on its own reconciliation.
    if (greeting === null || !stack.contains(greeting)) {
      if (greeting !== null) removeOwned()
      greeting = buildGreeting()
      prompts = buildPrompts(ctx)
    }
    if (prompts === null || !stack.contains(prompts)) {
      removeOwned()
      greeting = buildGreeting()
      prompts = buildPrompts(ctx)
    }
    // Place greeting right after the headline shell (children[1] in hero).
    const after = stack.children[1]
    if (greeting.previousElementSibling !== after) {
      stack.insertBefore(greeting, after === undefined ? null : after.nextElementSibling)
    }
    // Place prompts right before the input bar.
    if (inputBar !== null && prompts.nextElementSibling !== inputBar) {
      stack.insertBefore(prompts, inputBar)
    }
  }

  // childList covers hero mounts/unmounts; the data-phase attribute flip
  // (hero → active/settling) removes our blocks.
  const observer = new MutationObserver(() => { sync() })
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['data-phase'],
  })
  sync()

  return () => {
    observer.disconnect()
    removeOwned()
  }
}

/** Client plugin body: styles + the hero greeting blocks. */
export function apply(ctx: ClientContext): void {
  ctx.effect(() => installStyles(), 'dsh-greeting: styles')
  ctx.effect(() => installGreeting(ctx), 'dsh-greeting: hero greeting')
}
