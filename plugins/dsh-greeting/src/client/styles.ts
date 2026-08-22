/** Injected styles for the greeting block and the recommended-prompt chips.
 *  Every token rides the DSH design-token custom properties with a literal
 *  fallback so the blocks stay legible if the tokens ever move. */

const CSS = `
.dsh-greet {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  width: 100%;
  max-width: var(--dsh-composer-card-max-width, 748px);
  margin: 0 auto;
  padding: 0 24px;
  text-align: center;
  animation: dsh-greet-in 0.18s ease;
}
.dsh-greet-title {
  margin: 0;
  font-size: 15px;
  line-height: 22px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary, #e8ecf2);
}
.dsh-greet-sub {
  margin: 0;
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-secondary, #9aa4b5);
}
.dsh-greet-prompts {
  box-sizing: border-box;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  width: 100%;
  max-width: var(--dsh-composer-card-max-width, 748px);
  margin: 0 auto;
  padding: 0 24px;
  animation: dsh-greet-in 0.18s ease;
}
.dsh-greet-chip {
  padding: 6px 14px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(255, 255, 255, 0.08));
  border-radius: 999px;
  background: transparent;
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-secondary, #9aa4b5);
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
  transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease;
}
.dsh-greet-chip:hover {
  border-color: var(--dsw-alias-interactive-bg-hover, rgba(255, 255, 255, 0.08));
  background: var(--dsw-alias-interactive-bg-hover, rgba(255, 255, 255, 0.08));
  color: var(--dsw-alias-label-primary, #e8ecf2);
}
@keyframes dsh-greet-in {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
`

let installed = false

/** Inject the stylesheet once; returns the disposer. */
export function installStyles(): () => void {
  if (installed || typeof document === 'undefined') return () => {}
  const style = document.createElement('style')
  // HMR owns removal of `style[data-plugin]` tags matching the bundle id.
  style.setAttribute('data-plugin', '@dsh-external/dsh-greeting')
  style.textContent = CSS
  document.head.append(style)
  installed = true
  return () => {
    style.remove()
    installed = false
  }
}
