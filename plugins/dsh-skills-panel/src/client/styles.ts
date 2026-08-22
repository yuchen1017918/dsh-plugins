const STYLE_ID = 'dsh-skillspanel-styles'

const CSS_TEXT = String.raw`
.dsh-skillspanel-shell,.dsh-skillspanel-shell *{box-sizing:border-box}
.dsh-skillspanel-shell{width:100%;height:100%;min-height:0;overflow:auto;overscroll-behavior:contain;padding:28px clamp(20px,3vw,48px) calc(var(--dsh-composer-height,152px) + 36px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family,system-ui);scrollbar-gutter:stable}
.dsh-skillspanel-header{display:flex;align-items:flex-start;justify-content:space-between;gap:24px;max-width:1200px;margin:0 auto 18px}
.dsh-skillspanel-heading{display:flex;min-width:0;align-items:flex-start;gap:14px}.dsh-skillspanel-heading h1{margin:1px 0 3px;font-size:25px;line-height:31px;letter-spacing:-.025em}.dsh-skillspanel-heading p{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
.dsh-skillspanel-logo{display:inline-flex;width:44px;height:44px;flex:none;align-items:center;justify-content:center;border:1px solid color-mix(in srgb,var(--dsw-alias-state-business-primary) 25%,var(--dsw-alias-border-l2));border-radius:14px;background:color-mix(in srgb,var(--dsw-alias-state-business-tertiary) 76%,var(--dsw-alias-bg-base));box-shadow:var(--dsw-shadow-lv1);color:var(--dsw-alias-state-business-primary)}
.dsh-skillspanel-kicker{display:block;color:var(--dsw-alias-state-business-primary);font-size:10px;font-weight:700;line-height:15px;letter-spacing:.075em;text-transform:uppercase}
.dsh-skillspanel-header-actions{display:flex;flex:none;align-items:center;gap:8px}
.dsh-skillspanel-button{display:inline-flex;min-height:34px;align-items:center;justify-content:center;gap:7px;padding:6px 13px;border:1px solid transparent;border-radius:9px;font:600 12px/18px var(--dsw-font-family,system-ui);white-space:nowrap;cursor:pointer;transition:background var(--ds-transition-duration-fast,120ms),border-color var(--ds-transition-duration-fast,120ms),color var(--ds-transition-duration-fast,120ms)}.dsh-skillspanel-button svg{width:14px;height:14px}.dsh-skillspanel-button:disabled{cursor:not-allowed;opacity:.45}
.dsh-skillspanel-button--primary{border-color:var(--dsw-alias-button-info-fill);background:var(--dsw-alias-button-info-fill);color:var(--dsw-alias-label-primary-foreground)}.dsh-skillspanel-button--primary:hover:not(:disabled){border-color:var(--dsw-alias-button-info-hover);background:var(--dsw-alias-button-info-hover)}
.dsh-skillspanel-button--ghost{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary)}.dsh-skillspanel-button--ghost:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 38%,var(--dsw-alias-border-l2));background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-state-business-primary)}
.dsh-skillspanel-section{max-width:1200px;margin:0 auto 20px}
.dsh-skillspanel-section-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:10px;padding:0 2px}.dsh-skillspanel-section-heading h2{margin:0;font-size:14px;line-height:20px}.dsh-skillspanel-section-heading p{margin:2px 0 0;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:17px}
.dsh-skillspanel-count{flex:none;padding:2px 9px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;color:var(--dsw-alias-label-tertiary);font:600 10px/16px var(--dsw-font-family,system-ui);font-variant-numeric:tabular-nums}
.dsh-skillspanel-list{margin:0;padding:0;overflow:hidden;border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-bg-layer-1);box-shadow:var(--dsw-shadow-lv1);list-style:none}
.dsh-skillspanel-row{display:flex;align-items:center;gap:14px;padding:11px 14px;border-bottom:1px solid var(--dsw-alias-border-l2)}
.dsh-skillspanel-row:last-child{border-bottom:0}
.dsh-skillspanel-row:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dsh-skillspanel-row.is-off{opacity:.62}
.dsh-skillspanel-row.is-pending{pointer-events:none;opacity:.75}
.dsh-skillspanel-row-main{display:flex;min-width:0;flex:1;flex-direction:column;gap:3px}
.dsh-skillspanel-row-title{display:flex;min-width:0;align-items:center;gap:8px}
.dsh-skillspanel-row-title code{overflow:hidden;color:var(--dsw-alias-label-primary);font:600 12.5px/18px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;text-overflow:ellipsis;white-space:nowrap}
.dsh-skillspanel-row-desc{overflow:hidden;margin:0;color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:17px;text-overflow:ellipsis;white-space:nowrap}
.dsh-skillspanel-badge{flex:none;padding:1px 7px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-tertiary);font:500 9.5px/15px var(--dsw-font-family,system-ui)}
.dsh-skillspanel-badge.is-warn{border-color:color-mix(in srgb,var(--dsw-alias-state-warning-primary,var(--dsw-alias-state-error-primary)) 40%,var(--dsw-alias-border-l2));color:var(--dsw-alias-state-warning-primary,var(--dsw-alias-state-error-primary))}
.dsh-skillspanel-switch{position:relative;flex:none;width:36px;height:20px;padding:0;border:0;border-radius:999px;background:var(--dsw-alias-button-info-fill);cursor:pointer;transition:background var(--ds-transition-duration-fast,120ms)}
.dsh-skillspanel-switch[aria-checked='false']{background:var(--dsw-alias-border-l2)}
.dsh-skillspanel-switch.is-pending{opacity:.55;cursor:wait}
.dsh-skillspanel-switch-knob{position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-label-primary-foreground,#fff);box-shadow:0 1px 2px rgba(0,0,0,.25);transition:transform var(--ds-transition-duration-fast,120ms)}
.dsh-skillspanel-switch[aria-checked='false'] .dsh-skillspanel-switch-knob{transform:translateX(0)}
.dsh-skillspanel-switch[aria-checked='true'] .dsh-skillspanel-switch-knob{transform:translateX(16px)}
.dsh-skillspanel-switch:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px}
.dsh-skillspanel-empty{display:flex;min-height:90px;align-items:center;justify-content:center;padding:20px;border:1px dashed var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:18px;text-align:center}
.dsh-skillspanel-footnote{margin:8px 2px 0;color:var(--dsw-alias-label-tertiary);font-size:10.5px;line-height:16px}
.dsh-skillspanel-centered{display:flex;min-height:420px;flex-direction:column;align-items:center;justify-content:center;gap:9px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:12px}
.dsh-skillspanel-centered h2{margin:3px 0 0;color:var(--dsw-alias-label-primary);font-size:15px}.dsh-skillspanel-centered p{max-width:480px;margin:0 0 8px;color:var(--dsw-alias-label-secondary)}
.dsh-skillspanel-loader,.dsh-skillspanel-error-icon{display:inline-flex;width:46px;height:46px;align-items:center;justify-content:center;border-radius:14px;background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-state-business-primary);font-weight:700}
.dsh-skillspanel-loader svg{animation:dsh-skillspanel-spin 1.6s linear infinite}.dsh-skillspanel-error-icon{background:var(--dsw-alias-state-error-secondary);color:var(--dsw-alias-state-error-primary)}
.dsh-skillspanel-count.is-off{border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-tertiary);background:var(--dsw-alias-interactive-bg-hover)}
.dsh-skillspanel-writeback{overflow:hidden;border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-bg-layer-1);box-shadow:var(--dsw-shadow-lv1)}
.dsh-skillspanel-writeback-meta{display:flex;flex-wrap:wrap;align-items:center;gap:8px 20px;padding:10px 14px;border-bottom:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:17px;font-variant-numeric:tabular-nums}
.dsh-skillspanel-writeback-summary{margin:0;padding:9px 14px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:17px}
.dsh-skillspanel-inline-error{display:flex;max-width:1200px;align-items:center;gap:8px;margin:0 auto 14px;padding:9px 11px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 32%,var(--dsw-alias-border-l2));border-radius:9px;background:var(--dsw-alias-state-error-secondary);color:var(--dsw-alias-state-error-primary);font-size:11px;line-height:17px}
.dsh-skillspanel-sidebar-entry{display:flex;width:100%;height:32px;align-items:center;gap:9px;padding:0 12px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:400 13px/normal var(--dsw-font-family,system-ui);cursor:pointer;text-align:left}
.dsh-skillspanel-sidebar-entry:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dsh-skillspanel-sidebar-entry[data-active='true']{background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-state-business-primary)}
.dsh-skillspanel-sidebar-entry-icon{display:inline-flex;flex:none;align-items:center;justify-content:center}
.dsh-skillspanel-sidebar-entry-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-skillspanel-sidebar-panel-host{position:absolute;inset:0;z-index:40;overflow:hidden;background:var(--dsw-alias-bg-base)}
.dsh-skillspanel-sidebar-panel{position:relative;width:100%;height:100%;min-height:0;overflow:auto;background:var(--dsw-alias-bg-base)}
.dsh-skillspanel-sidebar-panel-close{position:absolute;z-index:50;top:14px;right:18px;display:inline-flex;width:30px;height:30px;align-items:center;justify-content:center;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);cursor:pointer;box-shadow:var(--dsw-shadow-lv1)}
.dsh-skillspanel-sidebar-panel-close:hover{border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 38%,var(--dsw-alias-border-l2));color:var(--dsw-alias-state-business-primary)}
.dsh-skillspanel-shell button:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px}
@keyframes dsh-skillspanel-spin{to{transform:rotate(360deg)}}
`

export function installStyles(): () => void {
  if (document.getElementById(STYLE_ID) !== null) return () => {}
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = CSS_TEXT
  document.head.appendChild(style)
  return () => {
    style.remove()
  }
}
