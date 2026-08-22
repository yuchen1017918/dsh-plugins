/** Injected styles for the context menu card and the transient toast.
 *  The card mirrors the DSH MenuDropdown design tokens (surface, inverted
 *  hairline border, shadow-lv3, 4px inset padding, r12) so a right-click menu
 *  looks native; every token carries a literal fallback for safety. */

const CSS = `
.dsh-ctxmenu {
  position: fixed;
  z-index: 1200;
  box-sizing: border-box;
  min-width: 200px;
  max-width: 320px;
  max-height: calc(100vh - 16px);
  overflow-y: auto;
  padding: 4px;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--dsw-alias-border-inverted, rgba(255, 255, 255, 0.12));
  border-radius: 12px;
  background: var(--dsw-specific-menu, #232c3d);
  box-shadow: var(--dsw-shadow-lv3, 0 12px 32px rgba(0, 0, 0, 0.45));
  color: var(--dsw-alias-label-primary, #e8ecf2);
  font-size: 14px;
  line-height: 22px;
}
.dsh-ctxmenu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 34px;
  padding: 6px 10px;
  border: none;
  border-radius: 8px;
  background: transparent;
  cursor: pointer;
  font: inherit;
  color: inherit;
  text-align: left;
}
.dsh-ctxmenu-item:hover:not(:disabled),
.dsh-ctxmenu-item.dsh-ctxmenu-highlighted {
  background: var(--dsw-alias-interactive-bg-hover, rgba(255, 255, 255, 0.08));
}
.dsh-ctxmenu-item:disabled {
  color: var(--dsw-alias-label-tertiary, #6b7482);
  cursor: default;
}
.dsh-ctxmenu-item.dsh-ctxmenu-danger {
  color: var(--dsw-alias-state-error-primary, #f2718b);
}
.dsh-ctxmenu-item.dsh-ctxmenu-danger:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover-danger, rgba(242, 113, 139, 0.16));
}
.dsh-ctxmenu-icon {
  display: inline-flex;
  flex: none;
  width: 16px;
  height: 16px;
  color: var(--dsw-alias-label-tertiary, #8b95a5);
}
.dsh-ctxmenu-item:hover:not(:disabled) .dsh-ctxmenu-icon,
.dsh-ctxmenu-item.dsh-ctxmenu-highlighted .dsh-ctxmenu-icon {
  color: inherit;
}
.dsh-ctxmenu-sep {
  flex: none;
  height: 1px;
  margin: 4px 8px;
  background: var(--dsw-alias-border-l2, rgba(255, 255, 255, 0.08));
}
.dsh-ctxmenu-toast {
  position: fixed;
  left: 50%;
  bottom: 28px;
  transform: translateX(-50%);
  z-index: 1300;
  padding: 6px 14px;
  border: 1px solid var(--dsw-alias-border-inverted, rgba(255, 255, 255, 0.12));
  border-radius: 999px;
  background: var(--dsw-specific-menu, #232c3d);
  box-shadow: var(--dsw-shadow-lv3, 0 12px 32px rgba(0, 0, 0, 0.45));
  color: var(--dsw-alias-label-primary, #e8ecf2);
  font-size: 13px;
  line-height: 20px;
  pointer-events: none;
  opacity: 0;
  transform: translateX(-50%) translateY(6px);
  transition: opacity 0.16s ease, transform 0.16s ease;
}
.dsh-ctxmenu-toast.dsh-ctxmenu-toast-visible {
  opacity: 1;
  transform: translateX(-50%) translateY(0);
}
.dsh-seltool {
  position: fixed;
  z-index: 1190;
  display: flex;
  gap: 2px;
  padding: 4px;
  border: 1px solid var(--dsw-alias-border-inverted, rgba(255, 255, 255, 0.12));
  border-radius: 10px;
  background: var(--dsw-specific-menu, #232c3d);
  box-shadow: var(--dsw-shadow-lv3, 0 12px 32px rgba(0, 0, 0, 0.45));
  color: var(--dsw-alias-label-primary, #e8ecf2);
  font-size: 13px;
  line-height: 18px;
  user-select: none;
  -webkit-user-select: none;
  opacity: 0;
  transform: translateY(4px);
  transition: opacity 0.12s ease, transform 0.12s ease;
  pointer-events: none;
}
.dsh-seltool.dsh-seltool-visible {
  opacity: 1;
  transform: none;
  pointer-events: auto;
}
.dsh-seltool-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 9px;
  border: none;
  border-radius: 7px;
  background: transparent;
  cursor: pointer;
  font: inherit;
  color: inherit;
}
.dsh-seltool-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(255, 255, 255, 0.08));
}
.dsh-seltool-icon {
  display: inline-flex;
  flex: none;
  width: 14px;
  height: 14px;
  color: var(--dsw-alias-label-tertiary, #8b95a5);
}
.dsh-seltool-btn:hover .dsh-seltool-icon {
  color: inherit;
}
.dsh-editbox {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: min(560px, 100%);
  box-sizing: border-box;
  padding: 8px;
  border: 1px solid var(--dsw-alias-border-inverted, rgba(255, 255, 255, 0.12));
  border-radius: 12px;
  background: var(--dsw-specific-menu, #232c3d);
  box-shadow: var(--dsw-shadow-lv3, 0 12px 32px rgba(0, 0, 0, 0.45));
  color: var(--dsw-alias-label-primary, #e8ecf2);
  font-size: 14px;
  line-height: 20px;
}
.dsh-editbox-head {
  display: flex;
  align-items: center;
  gap: 6px;
}
.dsh-editbox-arrow {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-tertiary, #8b95a5);
  cursor: pointer;
}
.dsh-editbox-arrow:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, rgba(255, 255, 255, 0.08));
  color: inherit;
}
.dsh-editbox-arrow:disabled {
  opacity: 0.4;
  cursor: default;
}
.dsh-editbox-meta {
  margin-left: auto;
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary, #8b95a5);
}
.dsh-editbox-input {
  width: 100%;
  min-height: 88px;
  resize: vertical;
  padding: 8px 10px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(255, 255, 255, 0.1));
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 14px;
  line-height: 20px;
  box-sizing: border-box;
}
.dsh-editbox-input:focus-visible {
  outline: none;
  border-color: var(--dsw-static-deepseek-400, #679efe);
}
.dsh-editbox-foot {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
.dsh-editbox-btn {
  padding: 5px 12px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(255, 255, 255, 0.1));
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-primary, #e8ecf2);
  font: inherit;
  font-size: 13px;
  line-height: 18px;
  cursor: pointer;
}
.dsh-editbox-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(255, 255, 255, 0.08));
}
.dsh-editbox-btn-primary {
  background: var(--dsw-alias-interactive-bg-hover, rgba(255, 255, 255, 0.08));
}
.dsh-editbox-btn-primary:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(255, 255, 255, 0.12));
}
.dsh-editcount {
  align-self: center;
  font-size: 11px;
  line-height: 1;
  color: var(--dsw-alias-label-tertiary, #8b95a5);
}
`

let installed = false

/** Install the stylesheet once; idempotent across re-applies. */
export function installStyles(): void {
  if (installed || typeof document === 'undefined') return
  const style = document.createElement('style')
  style.setAttribute('data-plugin-css', 'dsh-context-menu')
  style.textContent = CSS
  document.head.append(style)
  installed = true
}
