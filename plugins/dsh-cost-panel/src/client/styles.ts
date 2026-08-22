const STYLE_ID = 'dsh-costpanel-styles'

const CSS_TEXT = String.raw`
.dsh-costpanel-shell,.dsh-costpanel-shell *{box-sizing:border-box}
.dsh-costpanel-shell{width:100%;height:100%;min-height:0;overflow:auto;overscroll-behavior:contain;padding:28px clamp(20px,3vw,48px) calc(var(--dsh-composer-height,152px) + 36px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family,system-ui);scrollbar-gutter:stable}
.dsh-costpanel-header{display:flex;align-items:flex-start;justify-content:space-between;gap:24px;max-width:1200px;margin:0 auto 18px}
.dsh-costpanel-heading{display:flex;min-width:0;align-items:flex-start;gap:14px}.dsh-costpanel-heading h1{margin:1px 0 3px;font-size:25px;line-height:31px;letter-spacing:-.025em}.dsh-costpanel-heading p{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
.dsh-costpanel-logo{display:inline-flex;width:44px;height:44px;flex:none;align-items:center;justify-content:center;border:1px solid color-mix(in srgb,var(--dsw-alias-state-business-primary) 25%,var(--dsw-alias-border-l2));border-radius:14px;background:color-mix(in srgb,var(--dsw-alias-state-business-tertiary) 76%,var(--dsw-alias-bg-base));box-shadow:var(--dsw-shadow-lv1);color:var(--dsw-alias-state-business-primary)}
.dsh-costpanel-kicker{display:block;color:var(--dsw-alias-state-business-primary);font-size:10px;font-weight:700;line-height:15px;letter-spacing:.075em;text-transform:uppercase}
.dsh-costpanel-header-actions{display:flex;flex:none;align-items:center;gap:8px}
.dsh-costpanel-button{display:inline-flex;min-height:34px;align-items:center;justify-content:center;gap:7px;padding:6px 13px;border:1px solid transparent;border-radius:9px;font:600 12px/18px var(--dsw-font-family,system-ui);white-space:nowrap;cursor:pointer;transition:background var(--ds-transition-duration-fast,120ms),border-color var(--ds-transition-duration-fast,120ms),color var(--ds-transition-duration-fast,120ms)}.dsh-costpanel-button svg{width:14px;height:14px}.dsh-costpanel-button:disabled{cursor:not-allowed;opacity:.45}
.dsh-costpanel-button--primary{border-color:var(--dsw-alias-button-info-fill);background:var(--dsw-alias-button-info-fill);color:var(--dsw-alias-label-primary-foreground)}.dsh-costpanel-button--primary:hover:not(:disabled){border-color:var(--dsw-alias-button-info-hover);background:var(--dsw-alias-button-info-hover)}
.dsh-costpanel-button--ghost{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary)}.dsh-costpanel-button--ghost:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 38%,var(--dsw-alias-border-l2));background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-state-business-primary)}
.dsh-costpanel-stats{display:grid;max-width:1200px;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:0 auto 18px}
.dsh-costpanel-stat{position:relative;display:flex;min-height:82px;overflow:hidden;flex-direction:column;justify-content:center;padding:12px 15px;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}
.dsh-costpanel-stat:before{position:absolute;top:0;bottom:0;left:0;width:3px;background:var(--dsw-alias-state-business-primary);content:''}
.dsh-costpanel-stat.is-attention:before{background:var(--dsw-alias-state-error-primary)}
.dsh-costpanel-stat.is-error:before{background:var(--dsw-alias-state-warning-primary,var(--dsw-alias-state-error-primary))}
.dsh-costpanel-stat>span{color:var(--dsw-alias-label-tertiary);font-size:10px;font-weight:600;line-height:16px;text-transform:uppercase;letter-spacing:.055em}
.dsh-costpanel-stat>strong{overflow:hidden;margin-top:2px;font-size:19px;line-height:25px;text-overflow:ellipsis;white-space:nowrap}
.dsh-costpanel-stat>small{overflow:hidden;margin-top:2px;color:var(--dsw-alias-label-secondary);font-size:10px;line-height:15px;text-overflow:ellipsis;white-space:nowrap}
.dsh-costpanel-balance-row{display:flex;max-width:1200px;align-items:center;gap:26px;margin:0 auto 18px;padding:10px 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-1)}
.dsh-costpanel-balance-row>div{display:flex;min-width:0;flex-direction:column;gap:2px}.dsh-costpanel-balance-row>div span{color:var(--dsw-alias-label-tertiary);font-size:10px;line-height:15px}.dsh-costpanel-balance-row>div strong{font-size:13px;line-height:19px}
.dsh-costpanel-balance-row .dsh-costpanel-button{margin-left:auto}
.dsh-costpanel-peak{display:flex;max-width:1200px;align-items:center;gap:10px;margin:0 auto 14px;padding:9px 12px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warning-primary,var(--dsw-alias-state-error-primary)) 35%,var(--dsw-alias-border-l2));border-radius:9px;background:var(--dsw-alias-state-error-secondary);color:var(--dsw-alias-state-error-primary);font-size:11px;line-height:17px}.dsh-costpanel-peak span{color:var(--dsw-alias-label-secondary)}
.dsh-costpanel-section{max-width:1200px;margin:0 auto 18px}
.dsh-costpanel-section-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:10px;padding:0 2px}.dsh-costpanel-section-heading h2{margin:0;font-size:14px;line-height:20px}.dsh-costpanel-section-heading p{margin:2px 0 0;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:17px}
.dsh-costpanel-table-wrap{overflow:hidden;border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-bg-layer-1);box-shadow:var(--dsw-shadow-lv1)}
.dsh-costpanel-table{width:100%;border-collapse:collapse;font-size:12px}
.dsh-costpanel-table th,.dsh-costpanel-table td{padding:10px 14px;border-bottom:1px solid var(--dsw-alias-border-l2);text-align:right}
.dsh-costpanel-table tr:last-child th,.dsh-costpanel-table tr:last-child td{border-bottom:0}
.dsh-costpanel-table thead th{color:var(--dsw-alias-label-tertiary);font-size:10px;font-weight:600;line-height:16px;text-transform:uppercase;letter-spacing:.045em}
.dsh-costpanel-table tbody th{color:var(--dsw-alias-label-secondary);font-weight:600;text-align:left}
.dsh-costpanel-table td{color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums}
.dsh-costpanel-table tbody tr:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dsh-costpanel-table-cost{color:var(--dsw-alias-state-business-primary)!important;font-weight:650}
.dsh-costpanel-history{display:flex;overflow:hidden;flex-direction:column;border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-bg-layer-1);box-shadow:var(--dsw-shadow-lv1)}
.dsh-costpanel-history-row{display:grid;grid-template-columns:2fr 1fr 1fr 1fr;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid var(--dsw-alias-border-l2);font-size:11px;line-height:17px}
.dsh-costpanel-history-row:last-child{border-bottom:0}
.dsh-costpanel-history-row time{color:var(--dsw-alias-label-secondary);font-weight:600}
.dsh-costpanel-history-row span{color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.dsh-costpanel-history-row strong{color:var(--dsw-alias-state-business-primary);text-align:right;font-variant-numeric:tabular-nums}
.dsh-costpanel-session{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.dsh-costpanel-session>div{display:flex;min-width:0;flex-direction:column;gap:3px;padding:12px 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}
.dsh-costpanel-session span{color:var(--dsw-alias-label-tertiary);font-size:10px;line-height:15px}
.dsh-costpanel-session strong{font-size:15px;line-height:21px}
.dsh-costpanel-empty{display:flex;min-height:90px;align-items:center;justify-content:center;padding:20px;border:1px dashed var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:18px;text-align:center}
.dsh-costpanel-centered{display:flex;min-height:420px;flex-direction:column;align-items:center;justify-content:center;gap:9px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:12px}
.dsh-costpanel-centered h2{margin:3px 0 0;color:var(--dsw-alias-label-primary);font-size:15px}.dsh-costpanel-centered p{max-width:480px;margin:0 0 8px;color:var(--dsw-alias-label-secondary)}
.dsh-costpanel-loader,.dsh-costpanel-error-icon{display:inline-flex;width:46px;height:46px;align-items:center;justify-content:center;border-radius:14px;background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-state-business-primary);font-weight:700}
.dsh-costpanel-loader svg{animation:dsh-costpanel-spin 1.6s linear infinite}.dsh-costpanel-error-icon{background:var(--dsw-alias-state-error-secondary);color:var(--dsw-alias-state-error-primary)}
.dsh-costpanel-inline-error{display:flex;max-width:1200px;align-items:center;gap:8px;margin:0 auto 14px;padding:9px 11px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 32%,var(--dsw-alias-border-l2));border-radius:9px;background:var(--dsw-alias-state-error-secondary);color:var(--dsw-alias-state-error-primary);font-size:11px;line-height:17px}
.dsh-costpanel-sidebar-entry{display:flex;width:100%;height:32px;align-items:center;gap:9px;padding:0 12px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:400 13px/normal var(--dsw-font-family,system-ui);cursor:pointer;text-align:left}
.dsh-costpanel-sidebar-entry:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dsh-costpanel-sidebar-entry[data-active='true']{background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-state-business-primary)}
.dsh-costpanel-sidebar-entry-icon{display:inline-flex;flex:none;align-items:center;justify-content:center}
.dsh-costpanel-sidebar-entry-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-costpanel-sidebar-panel-host{position:absolute;inset:0;z-index:40;overflow:hidden;background:var(--dsw-alias-bg-base)}
.dsh-costpanel-sidebar-panel{position:relative;width:100%;height:100%;min-height:0;overflow:auto;background:var(--dsw-alias-bg-base)}
.dsh-costpanel-sidebar-panel-close{position:absolute;z-index:50;top:14px;right:18px;display:inline-flex;width:30px;height:30px;align-items:center;justify-content:center;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);cursor:pointer;box-shadow:var(--dsw-shadow-lv1)}
.dsh-costpanel-sidebar-panel-close:hover{border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 38%,var(--dsw-alias-border-l2));color:var(--dsw-alias-state-business-primary)}
.dsh-costpanel-shell button:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px}
@keyframes dsh-costpanel-spin{to{transform:rotate(360deg)}}
.dsh-costpanel-modal{position:fixed;inset:0;z-index:9990;display:flex;align-items:center;justify-content:center;padding:24px;background:color-mix(in srgb,var(--dsw-alias-bg-base,var(--dsw-alias-bg-layer-1)) 72%,transparent);backdrop-filter:blur(3px)}
.dsh-costpanel-modal-card{width:100%;max-width:420px;padding:22px 24px;border:1px solid var(--dsw-alias-border-l2);border-radius:16px;background:var(--dsw-alias-bg-layer-1);box-shadow:var(--dsw-shadow-lv3,var(--dsw-shadow-lv1));color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family,system-ui)}
.dsh-costpanel-modal-title{margin:0 0 8px;font-size:16px;line-height:23px;letter-spacing:-.01em}
.dsh-costpanel-modal-body{margin:0 0 14px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:19px}
.dsh-costpanel-modal-input{width:100%;height:36px;padding:7px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:9px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:500 13px/20px var(--dsw-font-family,system-ui);outline:0}
.dsh-costpanel-modal-input:focus{border-color:var(--dsw-alias-state-business-primary);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-state-business-primary) 18%,transparent)}
.dsh-costpanel-modal-input[aria-invalid='true']{border-color:var(--dsw-alias-state-error-primary)}
.dsh-costpanel-modal-error{margin:8px 0 0;color:var(--dsw-alias-state-error-primary);font-size:11px;line-height:16px}
.dsh-costpanel-modal-actions{display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-top:16px}
.dsh-costpanel-gate{overflow:hidden;border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-bg-layer-1);box-shadow:var(--dsw-shadow-lv1)}
.dsh-costpanel-gate-row{display:flex;min-height:44px;align-items:center;gap:10px;padding:9px 14px;border-bottom:1px solid var(--dsw-alias-border-l2);font-size:12px;line-height:18px}
.dsh-costpanel-gate-row:last-child{border-bottom:0}
.dsh-costpanel-gate-row>span:first-child{color:var(--dsw-alias-label-secondary)}
.dsh-costpanel-gate-row strong{color:var(--dsw-alias-state-business-primary);font-variant-numeric:tabular-nums}
.dsh-costpanel-gate-row small{overflow:hidden;color:var(--dsw-alias-label-tertiary);font-size:10px;line-height:15px;text-overflow:ellipsis;white-space:nowrap}
.dsh-costpanel-gate-row .dsh-costpanel-button{margin-left:auto;min-height:28px;padding:4px 10px;font-size:11px;line-height:16px}
.dsh-costpanel-switch{position:relative;flex:none;width:34px;height:19px;margin-left:auto;padding:0;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-layer-3);cursor:pointer;transition:background var(--ds-transition-duration-fast,120ms),border-color var(--ds-transition-duration-fast,120ms)}
.dsh-costpanel-switch[aria-checked='true']{border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-state-business-primary)}
.dsh-costpanel-switch-thumb{position:absolute;top:2px;left:2px;width:13px;height:13px;border-radius:50%;background:var(--dsw-alias-label-primary-foreground,var(--dsw-alias-bg-base));box-shadow:var(--dsw-shadow-lv1);transition:transform var(--ds-transition-duration-fast,120ms)}
.dsh-costpanel-switch[aria-checked='true'] .dsh-costpanel-switch-thumb{transform:translateX(15px)}
@media(max-width:1100px){.dsh-costpanel-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.dsh-costpanel-session{grid-template-columns:repeat(2,minmax(0,1fr))}.dsh-costpanel-history-row{grid-template-columns:1.4fr 1fr 1fr}}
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
