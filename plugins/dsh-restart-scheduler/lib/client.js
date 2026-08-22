/**
 * dsh-restart-scheduler — client half (browser bundle, __ModuleLoader__ format).
 *
 * 侧边栏「Restart」入口（Skills & MCP 之后）+ 倒计时弹窗：
 *  - +30s / +1min / +5min / Restart now 预约；Cancel 取消；✕/点外部/Esc 关闭
 *  - 轮询 GET /dsh-restart/status：预约倒计时、等待忙时会话数、重启进行中
 *  - 任意会话预约后，其他会话的入口也会显示脉冲圆点（全局可见）
 */
window.__ModuleLoader__.load({
  id: "@dsh-external/dsh-restart-scheduler",
  factory: () => {
    const STYLE_ID = "dsh-restart-styles"
    const ICON = '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M13.5 8a5.5 5.5 0 1 1-1.61-3.89" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M13.5 1.5v3h-3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'

    let entry = null
    let overlay = null
    let statusEl = null
    let subEl = null
    let last = { state: "idle", scheduleAt: null, busy: 0, now: 0 }

    function installStyles() {
      document.getElementById(STYLE_ID)?.remove()
      const style = document.createElement("style")
      style.id = STYLE_ID
      style.textContent = [
        `.dsh-restart-entry{display:flex;width:100%;height:32px;align-items:center;gap:9px;padding:0 12px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:400 13px/normal var(--dsw-font-family,system-ui);cursor:pointer;text-align:left}`,
        `.dsh-restart-entry:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}`,
        `.dsh-restart-entry[data-active='true']{background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-state-business-primary)}`,
        `.dsh-restart-entry-icon{display:inline-flex;flex:none;align-items:center;justify-content:center}`,
        `.dsh-restart-label{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}`,
        `.dsh-restart-dot{display:none;flex:none;width:7px;height:7px;border-radius:50%;background:var(--dsw-alias-state-error-primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-error-primary) 14%,transparent)}`,
        `.dsh-restart-entry[data-pending='true'] .dsh-restart-dot{display:inline-block;animation:dsh-restart-pulse 1.4s ease-in-out infinite}`,
        `@keyframes dsh-restart-pulse{0%,100%{opacity:1}50%{opacity:.35}}`,
        `.dsh-restart-overlay{position:fixed;inset:0;z-index:9990;display:none;align-items:center;justify-content:center;padding:24px;background:color-mix(in srgb,var(--dsw-alias-bg-base,var(--dsw-alias-bg-layer-1)) 72%,transparent);backdrop-filter:blur(3px)}`,
        `.dsh-restart-overlay:not([hidden]){display:flex}`,
        `.dsh-restart-card{width:100%;max-width:400px;padding:20px 22px;border:1px solid var(--dsw-alias-border-l2);border-radius:16px;background:var(--dsw-alias-bg-layer-1);box-shadow:var(--dsw-shadow-lv3,var(--dsw-shadow-lv1));color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family,system-ui)}`,
        `.dsh-restart-head{display:flex;align-items:center;justify-content:space-between;gap:12px}`,
        `.dsh-restart-head h2{margin:0;font-size:15px;line-height:22px}`,
        `.dsh-restart-x{display:inline-flex;width:30px;height:30px;align-items:center;justify-content:center;padding:0;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}`,
        `.dsh-restart-x:hover{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}`,
        `.dsh-restart-status{margin:14px 0 4px;font-size:13px;line-height:20px}`,
        `.dsh-restart-sub{margin:0 0 14px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:17px}`,
        `.dsh-restart-actions{display:flex;flex-wrap:wrap;gap:8px}`,
        `.dsh-restart-btn{display:inline-flex;min-height:32px;align-items:center;justify-content:center;gap:6px;padding:5px 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:9px;background:var(--dsw-alias-button-elevated-fill,#f4f4f5);color:var(--dsw-alias-label-primary,#1a1a1a);font:600 12px/18px var(--dsw-font-family,system-ui);cursor:pointer;white-space:nowrap}`,
        `.dsh-restart-btn:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 38%,var(--dsw-alias-border-l2));background:var(--dsw-alias-interactive-bg-hover)}`,
        `.dsh-restart-btn--primary{border-color:var(--dsw-alias-state-business-primary);background:color-mix(in srgb,var(--dsw-alias-state-business-tertiary) 60%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-state-business-primary)}`,
        `.dsh-restart-btn:disabled{cursor:not-allowed;opacity:.5}`,
      ].join("\n")
      document.head.append(style)
      return () => style.remove()
    }

    function mmss(totalSeconds) {
      const s = Math.max(0, Math.round(totalSeconds))
      const m = Math.floor(s / 60)
      const r = s % 60
      return m > 0 ? `${m}m ${String(r).padStart(2, "0")}s` : `${r}s`
    }

    async function fetchStatus() {
      try {
        const r = await fetch("/dsh-restart/status", { cache: "no-store" })
        if (!r.ok) return
        last = await r.json()
        render()
      } catch (_) { /* dsh 重启中请求失败属预期 */ }
    }

    async function post(path, body) {
      try {
        const r = await fetch(path, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body ?? {}),
        })
        if (r.ok) { last = await r.json(); render() }
        else if (r.status === 409) { last = { ...last, state: "restarting" }; render() }
      } catch (_) { /* noop */ }
    }

    function render() {
      if (entry) {
        entry.setAttribute("data-pending", last.state !== "idle" ? "true" : "false")
        entry.setAttribute("data-active", overlay && !overlay.hidden ? "true" : "false")
      }
      if (!statusEl || !subEl) return
      const busyLabel = last.busy === 1 ? "1 busy session" : `${last.busy} busy sessions`
      const diff = last.scheduleAt ? (last.scheduleAt - last.now) / 1000 : 0
      if (last.state === "idle") {
        statusEl.textContent = "No restart scheduled"
        subEl.textContent = "Schedule a restart — it waits for other busy sessions to finish first."
      } else if (last.state === "scheduled") {
        statusEl.textContent = `Restart in ${mmss(diff)}`
        subEl.textContent = "At the scheduled time, busy sessions are waited out automatically."
      } else if (last.state === "waiting") {
        statusEl.textContent = `Restart due — waiting for ${busyLabel}…`
        subEl.textContent = "Another session is still working. The restart fires as soon as it goes idle."
      } else if (last.state === "restarting") {
        statusEl.textContent = "Restarting… the page will reconnect shortly"
        subEl.textContent = "If nothing happens in ~30s, refresh this page."
      }
      const disabled = last.state === "restarting"
      for (const b of overlay.querySelectorAll(".dsh-restart-btn, .dsh-restart-x")) b.disabled = disabled
    }

    function buildOverlay() {
      overlay = document.createElement("div")
      overlay.className = "dsh-restart-overlay"
      overlay.setAttribute("role", "dialog")
      overlay.setAttribute("aria-modal", "true")
      overlay.setAttribute("aria-label", "Restart DSH")
      overlay.hidden = true
      overlay.innerHTML = `
        <div class="dsh-restart-card">
          <div class="dsh-restart-head">
            <h2>Restart DSH</h2>
            <button type="button" class="dsh-restart-x" aria-label="Close">✕</button>
          </div>
          <p class="dsh-restart-status"></p>
          <p class="dsh-restart-sub"></p>
          <div class="dsh-restart-actions">
            <button type="button" class="dsh-restart-btn" data-sec="30">+30s</button>
            <button type="button" class="dsh-restart-btn" data-sec="60">+1min</button>
            <button type="button" class="dsh-restart-btn" data-sec="300">+5min</button>
            <button type="button" class="dsh-restart-btn dsh-restart-btn--primary" data-sec="0">Restart now</button>
            <button type="button" class="dsh-restart-btn" data-action="cancel">Cancel</button>
          </div>
        </div>`
      statusEl = overlay.querySelector(".dsh-restart-status")
      subEl = overlay.querySelector(".dsh-restart-sub")
      overlay.querySelector(".dsh-restart-x").addEventListener("click", close)
      for (const b of overlay.querySelectorAll("[data-sec]")) {
        b.addEventListener("click", () => { void post("/dsh-restart/schedule", { seconds: Number(b.dataset.sec) }) })
      }
      overlay.querySelector("[data-action='cancel']").addEventListener("click", () => { void post("/dsh-restart/cancel").then(close) })
      overlay.addEventListener("click", (e) => { if (e.target === overlay) close() })
      document.body.append(overlay)
    }

    function open() {
      if (!overlay) buildOverlay()
      overlay.hidden = false
      void fetchStatus()
      render()
    }

    function close() {
      if (overlay) overlay.hidden = true
      render()
    }

    function onKey(ev) {
      if (ev.key === "Escape" && overlay && !overlay.hidden) close()
    }

    function buildEntry() {
      entry = document.createElement("button")
      entry.type = "button"
      entry.className = "dsh-restart-entry"
      entry.setAttribute("data-dsh-restart-entry", "")
      entry.setAttribute("aria-label", "Restart DSH")
      entry.innerHTML = `<span class="dsh-restart-entry-icon">${ICON}</span><span class="dsh-restart-label">Restart</span><span class="dsh-restart-dot"></span>`
      entry.addEventListener("click", () => { overlay && !overlay.hidden ? close() : open() })
    }

    function syncEntry() {
      const anchor = document.querySelector("[data-dsh-skills-panel-entry]") || document.querySelector("[data-dsh-automation-entry]")
      if (!anchor || !anchor.parentElement) return
      if (!entry || !entry.isConnected) buildEntry()
      if (entry.previousElementSibling !== anchor) anchor.insertAdjacentElement("afterend", entry)
    }

    function apply() {
      const stopStyles = installStyles()
      buildOverlay()
      syncEntry()
      const observer = new MutationObserver(() => syncEntry())
      observer.observe(document.body, { childList: true, subtree: true })
      document.addEventListener("keydown", onKey)
      void fetchStatus()
      const timer = setInterval(() => { void fetchStatus() }, 1500)
      return () => {
        observer.disconnect()
        document.removeEventListener("keydown", onKey)
        clearInterval(timer)
        entry?.remove()
        overlay?.remove()
        stopStyles()
      }
    }

    return { apply, inject: [] }
  }
})
