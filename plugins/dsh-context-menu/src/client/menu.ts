/** Dependency-free context menu singleton: one fixed-position card appended
 *  to <body>, opened at pointer coordinates with viewport clamping, closed by
 *  outside pointer-down / Escape / scroll / blur, with Arrow/Enter keyboard
 *  navigation. Styled by styles.ts against the DSH design tokens. */

export type MenuIcon = 'copy' | 'markdown' | 'quote' | 'branch' | 'id' | 'open' | 'session' | 'chevron-left' | 'chevron-right'

export interface MenuItem {
  label: string
  icon?: MenuIcon
  disabled?: boolean
  danger?: boolean
  onSelect: () => void
}

export type MenuEntry = MenuItem | { separator: true }

/** 16px stroke icons in the DSH outline style (currentColor). */
const ICONS: Readonly<Record<MenuIcon, string>> = {
  copy: '<rect x="6.5" y="6.5" width="6" height="6" rx="1.2"/><path d="M9.5 6.5V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v3.5a1 1 0 0 0 1 1h1.5"/>',
  markdown: '<path d="M4 3.5A1.5 1.5 0 0 1 5.5 2h5L13 4.5v8A1.5 1.5 0 0 1 11.5 14h-6A1.5 1.5 0 0 1 4 12.5z"/><path d="M10.5 2v2.5H13"/><path d="M8 6.5v4M6 9l2 2 2-2"/>',
  quote: '<path d="M3 6.8a1.3 1.3 0 0 1 1.3-1.3h.9v1.9H4.3v1.1h2.4V11H3z"/><path d="M8.9 6.8a1.3 1.3 0 0 1 1.3-1.3h.9v1.9h-.9v1.1h2.4V11h-3.7z"/>',
  branch: '<circle cx="4.5" cy="4" r="1.6"/><circle cx="4.5" cy="12" r="1.6"/><circle cx="11.5" cy="4.5" r="1.6"/><path d="M4.5 5.6v4.8M4.5 7.5c3.2 0 3.9-1.8 6.5-1.8"/>',
  id: '<path d="M6.2 4 5.2 12M10.8 4 9.8 12M4.4 6.8h7.2M4 9.6h7.2"/>',
  open: '<path d="M3 8.5h9M8.8 4.8 12.3 8.5 8.8 12.2"/>',
  session: '<path d="M3 4.5A1.5 1.5 0 0 1 4.5 3h7A1.5 1.5 0 0 1 13 4.5v5A1.5 1.5 0 0 1 11.5 11H7.4L3.5 13.6V11A1.5 1.5 0 0 1 2 9.5z"/>',
  'chevron-left': '<path d="M10 4 5.5 8 10 12"/>',
  'chevron-right': '<path d="M6 4l4.5 4L6 12"/>',
}

const SVG_NS = 'http://www.w3.org/2000/svg'

/** 16px outline icon element (currentColor), shared by menu and toolbar. */
export function createMenuIcon(name: MenuIcon, size = 16): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('viewBox', '0 0 16 16')
  svg.setAttribute('width', String(size))
  svg.setAttribute('height', String(size))
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '1.3')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  svg.innerHTML = ICONS[name]
  return svg
}

function iconSvg(name: MenuIcon): SVGSVGElement {
  return createMenuIcon(name)
}

function isSeparator(entry: MenuEntry): entry is { separator: true } {
  return 'separator' in entry
}

class ContextMenuHost {
  private root: HTMLDivElement | null = null
  private buttons: Array<HTMLButtonElement | null> = []
  private entries: MenuEntry[] = []
  private highlighted = -1
  private disposers: Array<() => void> = []

  open(x: number, y: number, entries: MenuEntry[]): void {
    this.close()
    if (entries.length === 0) return
    this.entries = entries
    this.ensureRoot()

    for (const entry of entries) {
      if (isSeparator(entry)) {
        const sep = document.createElement('div')
        sep.className = 'dsh-ctxmenu-sep'
        sep.setAttribute('role', 'separator')
        this.root!.append(sep)
        this.buttons.push(null)
        continue
      }
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'dsh-ctxmenu-item'
      if (entry.danger === true) button.classList.add('dsh-ctxmenu-danger')
      button.setAttribute('role', 'menuitem')
      if (entry.disabled === true) button.disabled = true
      if (entry.icon !== undefined) {
        const wrap = document.createElement('span')
        wrap.className = 'dsh-ctxmenu-icon'
        wrap.append(iconSvg(entry.icon))
        button.append(wrap)
      }
      const label = document.createElement('span')
      label.textContent = entry.label
      button.append(label)
      const index = this.buttons.length
      button.addEventListener('mouseenter', () => { this.setHighlight(index) })
      button.addEventListener('click', (e) => {
        e.stopPropagation()
        this.close()
        if (entry.disabled !== true) entry.onSelect()
      })
      this.root!.append(button)
      this.buttons.push(button)
    }

    // Position after measuring; clamp to the viewport with an 8px margin.
    const rect = this.root!.getBoundingClientRect()
    const margin = 8
    const left = Math.min(x, window.innerWidth - rect.width - margin)
    const top = Math.min(y, window.innerHeight - rect.height - margin)
    this.root!.style.left = `${Math.max(margin, left)}px`
    this.root!.style.top = `${Math.max(margin, top)}px`

    this.installGlobalDisposers()
  }

  close(): void {
    if (this.root === null) return
    for (const dispose of this.disposers) dispose()
    this.disposers = []
    this.root.remove()
    this.root = null
    this.buttons = []
    this.entries = []
    this.highlighted = -1
  }

  private ensureRoot(): void {
    if (this.root !== null) return
    const root = document.createElement('div')
    root.className = 'dsh-ctxmenu'
    root.setAttribute('role', 'menu')
    root.setAttribute('data-dsh-context-menu', '')
    document.body.append(root)
    this.root = root
  }

  private setHighlight(index: number): void {
    if (index === this.highlighted) return
    if (this.highlighted >= 0) {
      const prev = this.buttons[this.highlighted]
      if (prev !== undefined && prev !== null) prev.classList.remove('dsh-ctxmenu-highlighted')
    }
    this.highlighted = index
    if (index >= 0) {
      const next = this.buttons[index]
      if (next !== undefined && next !== null) next.classList.add('dsh-ctxmenu-highlighted')
    }
  }

  private move(delta: number): void {
    if (this.buttons.length === 0) return
    let index = this.highlighted + delta
    let guard = 0
    while (guard++ < this.buttons.length) {
      if (index < 0) index = this.buttons.length - 1
      if (index >= this.buttons.length) index = 0
      const candidate = this.buttons[index]
      if (candidate !== undefined && candidate !== null && !candidate.disabled) break
      index += delta
    }
    this.setHighlight(index)
  }

  private installGlobalDisposers(): void {
    const onPointerDown = (e: MouseEvent): void => {
      if (this.root === null) return
      const target = e.target
      if (target instanceof Node && this.root.contains(target)) return
      this.close()
    }
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.preventDefault()
        this.close()
        return
      }
      if (e.key === 'ArrowDown') { e.preventDefault(); this.move(1); return }
      if (e.key === 'ArrowUp') { e.preventDefault(); this.move(-1); return }
      if (e.key === 'Enter') {
        e.preventDefault()
        const target = this.buttons[this.highlighted]
        if (target !== undefined && target !== null && !target.disabled) {
          const entry = this.entries[this.highlighted]
          this.close()
          if (entry !== undefined && !isSeparator(entry) && entry.disabled !== true) entry.onSelect()
        }
      }
    }
    const onScroll = (): void => { this.close() }
    const onBlur = (): void => { this.close() }
    const onResize = (): void => { this.close() }
    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('blur', onBlur)
    window.addEventListener('resize', onResize)
    this.disposers = [
      () => document.removeEventListener('pointerdown', onPointerDown, true),
      () => document.removeEventListener('keydown', onKeyDown, true),
      () => window.removeEventListener('scroll', onScroll, true),
      () => window.removeEventListener('blur', onBlur),
      () => window.removeEventListener('resize', onResize),
    ]
  }
}

export const contextMenu = new ContextMenuHost()

let toastTimer: ReturnType<typeof setTimeout> | undefined
let toastEl: HTMLDivElement | null = null

/** Transient bottom-center pill (1.4s), single instance. */
export function showToast(text: string): void {
  if (toastEl === null) {
    toastEl = document.createElement('div')
    toastEl.className = 'dsh-ctxmenu-toast'
    document.body.append(toastEl)
  }
  toastEl.textContent = text
  // Restart the CSS transition by forcing a reflow between class flips.
  void toastEl.offsetWidth
  toastEl.classList.add('dsh-ctxmenu-toast-visible')
  if (toastTimer !== undefined) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastEl?.classList.remove('dsh-ctxmenu-toast-visible')
  }, 1400)
}

/** Clipboard write with a safe fallback for non-secure contexts. */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard !== undefined && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // fall through to the execCommand path
  }
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.append(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    textarea.remove()
    return ok
  } catch {
    return false
  }
}
