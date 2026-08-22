/**
 * dsh-aqua-sync — client half (browser bundle, __ModuleLoader__ format).
 *
 * 1) Syncs dsh-client-ui-aqua's per-origin storage (localStorage keys + IndexedDB
 *    wallpaper blob) through the host-side /aqua-sync routes, so a wallpaper set
 *    under one origin (e.g. 127.0.0.1:3080) shows up under others
 *    (localhost / LAN IPs) as well.
 * 2) Meteor trail: on the chat page (data-phase=hero/active) with the aqua theme
 *    on, a comet-particle trail follows the mouse — except over glassy areas
 *    (input bar, sidebar, menus, header, …) where it neither spawns nor lingers.
 *    Toggle: localStorage dsh.ui-aqua.meteor === "0" disables it (synced too).
 *
 * Sync strategy:
 *  - boot: local keys empty  -> pull server snapshot (+ blob) -> reload once;
 *          local keys present -> push (deduped against the server snapshot);
 *  - every 5s: fingerprint change -> push (write propagation, ≤5s latency).
 * All fetches fail silently (not logged in / route missing -> just skip).
 */
window.__ModuleLoader__.load({
  id: "dsh-aqua-sync",
  factory: () => {
    const KEYS = [
      "dsh.ui-aqua.enabled",
      "dsh.ui-aqua.blur",
      "dsh.ui-aqua.frost",
      "dsh.ui-aqua.fluidHue",
      "dsh.ui-aqua.fluidDepth",
      "dsh.ui-aqua.bgBrightness",
      "dsh.ui-aqua.wallpaperBlur",
      "dsh.ui-aqua.wallpaperFrost",
      "dsh.ui-aqua.videoBlur",
      "dsh.ui-aqua.videoBrightness",
      "dsh.ui-aqua.mode",
      "dsh.ui-aqua.background",
      "dsh.ui-aqua.wallpaper",
      "dsh.ui-aqua.whale",
      "dsh.ui-aqua.critters",
      "dsh.ui-aqua.mesh",
      "dsh.ui-aqua.spotlight",
      "dsh.ui-aqua.press",
      "dsh.ui-aqua.meteor"
    ]
    const DB_NAME = "dsh-aqua-media"
    const STORE = "wallpaper"

    // ---------- local storage helpers ----------
    function readLocal() {
      const s = {}
      for (const k of KEYS) {
        const v = localStorage.getItem(k)
        if (v !== null) s[k] = v
      }
      return s
    }
    function writeLocal(s) {
      for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v)
    }
    function fingerprint(s) {
      return JSON.stringify(Object.entries(s).sort((a, b) => (a[0] < b[0] ? -1 : 1)))
    }

    // ---------- IndexedDB helpers (same DB the aqua plugin uses) ----------
    function openDb() {
      return new Promise((res, rej) => {
        const r = indexedDB.open(DB_NAME, 1)
        r.onupgradeneeded = () => {
          if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE)
        }
        r.onsuccess = () => res(r.result)
        r.onerror = () => rej(r.error || new Error("idb open failed"))
      })
    }
    async function idbGet(id) {
      try {
        const db = await openDb()
        const v = await new Promise((res) => {
          const q = db.transaction(STORE, "readonly").objectStore(STORE).get(id)
          q.onsuccess = () => res(q.result)
          q.onerror = () => res(null)
        })
        db.close()
        return v ?? null
      } catch { return null }
    }
    async function idbPut(id, blob) {
      try {
        const db = await openDb()
        await new Promise((res) => {
          const q = db.transaction(STORE, "readwrite").objectStore(STORE).put(blob, id)
          q.onsuccess = () => res()
          q.onerror = () => res()
        })
        db.close()
      } catch { /* ignore */ }
    }

    // ---------- server transport ----------
    async function fetchState() {
      try {
        const r = await fetch("/aqua-sync/state", { method: "GET", cache: "no-store" })
        if (!r.ok) return null
        return await r.json()
      } catch { return null }
    }
    async function pushState(state) {
      try {
        await fetch("/aqua-sync/state", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(state)
        })
      } catch { /* ignore */ }
    }
    async function fetchBlob() {
      try {
        const r = await fetch("/aqua-sync/blob", { cache: "no-store" })
        if (!r.ok) return null
        return await r.blob()
      } catch { return null }
    }
    async function pushBlob(blob) {
      try { await fetch("/aqua-sync/blob", { method: "PUT", body: blob }) } catch { /* ignore */ }
    }

    // ---------- meteor trail (mouse-following comet particles) ----------
    // 聊天页（data-phase=hero/active）且 aqua 主题开启时，鼠标移动撒出流星尾缀
    // 粒子；输入框、侧边栏等已有光晕磨砂质感的玻璃区域不生成、飘入即淡出。
    function startMeteor() {
      // 防重入：client-hmr 原位换 fiber 时先清理旧实例
      const prev = window.__dshAquaMeteor
      if (prev && typeof prev.dispose === "function") {
        try { prev.dispose() } catch { /* ignore */ }
      }

      const METEOR_KEY = "dsh.ui-aqua.meteor"   // localStorage === "0" 时关闭
      const MAX_PARTICLES = 70
      const EXCLUDE = [
        "[class*=sidebarCol]",   // 侧边栏（玻璃本体，含根）
        "[data-dsh-inputbar]",   // 输入栏
        "[data-composer-card]",  // 输入卡片
        "[data-dsh-stats]",      // 输入栏统计行
        "[data-dsh-trajectory]", // 轨迹/overlay 玻璃
        "[data-dsh-details]",    // 详情列
        "[data-dsh-surface]",    // 玻璃小按钮（新会话等）
        "[data-dsh-add]",        // 附件按钮
        '[role="menu"]', '[role="dialog"]', '[role="alert"]', '[role="tooltip"]',
        "header"                 // 顶栏玻璃
      ].join(", ")

      const reduceMotion =
        typeof matchMedia === "function" &&
        matchMedia("(prefers-reduced-motion: reduce)").matches

      let canvas = null
      let ctx2d = null
      let sprite = null
      let raf = 0
      let stateAt = 0
      let last = { x: 0, y: 0, t: 0 }
      let particles = []
      let excludeRects = []
      let rectsAt = 0
      let enabled = false
      let dark = true
      let disposed = false

      function chatPageOn() {
        return document.querySelector('[data-phase="hero"], [data-phase="active"]') !== null
      }
      function aquaOn() {
        return document.documentElement.hasAttribute("data-dsh-aqua")
      }
      function meteorOn() {
        return localStorage.getItem(METEOR_KEY) !== "0"
      }

      function updateState() {
        enabled = !reduceMotion && aquaOn() && meteorOn() && chatPageOn()
        dark = document.body.hasAttribute("data-ds-dark-theme")
        if (canvas) canvas.style.display = enabled ? "block" : "none"
        if (!enabled) { particles.length = 0; excludeRects.length = 0 }
      }

      function buildSprite() {
        const s = document.createElement("canvas")
        s.width = s.height = 64
        const c = s.getContext("2d")
        const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
        g.addColorStop(0, "rgba(255,255,255,0.95)")
        g.addColorStop(0.25, "rgba(190,214,255,0.55)")
        g.addColorStop(0.6, "rgba(126,164,223,0.18)")
        g.addColorStop(1, "rgba(126,164,223,0)")
        c.fillStyle = g
        c.fillRect(0, 0, 64, 64)
        return s
      }

      function resize() {
        if (!canvas) return
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        const w = Math.max(1, Math.floor(window.innerWidth * dpr))
        const h = Math.max(1, Math.floor(window.innerHeight * dpr))
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w
          canvas.height = h
        }
        canvas.style.width = window.innerWidth + "px"
        canvas.style.height = window.innerHeight + "px"
      }

      function refreshRects() {
        rectsAt = Date.now()
        excludeRects.length = 0
        for (const el of document.querySelectorAll(EXCLUDE)) {
          const cs = getComputedStyle(el)
          if (cs.display === "none" || cs.visibility === "hidden") continue
          const r = el.getBoundingClientRect()
          if (r.width < 2 || r.height < 2) continue
          excludeRects.push({ left: r.left - 6, top: r.top - 6, right: r.right + 6, bottom: r.bottom + 6 })
        }
      }
      function inExclude(x, y) {
        for (const r of excludeRects) {
          if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return true
        }
        return false
      }

      function onMouseMove(e) {
        if (disposed || !enabled) return
        const now = performance.now()
        const dt = now - last.t
        last.t = now
        const dx = e.clientX - last.x
        const dy = e.clientY - last.y
        last.x = e.clientX
        last.y = e.clientY
        if (dt <= 0 || Math.hypot(dx, dy) < 3) return
        if (e.target instanceof Element && e.target.closest(EXCLUDE)) return
        spawn(e.clientX, e.clientY, dx / dt, dy / dt)
      }

      function spawn(x, y, mvx, mvy) {
        if (particles.length >= MAX_PARTICLES) particles.shift()
        const speed = Math.hypot(mvx, mvy) || 1
        const ux = mvx / speed
        const uy = mvy / speed
        const ang = Math.random() * Math.PI * 2
        const r = 0.25 + Math.random() * 0.9
        const kick = Math.min(speed, 3.2) * 0.28
        particles.push({
          x, y,
          vx: -ux * kick + Math.cos(ang) * r,
          vy: -uy * kick + Math.sin(ang) * r,
          born: performance.now(),
          life: 380 + Math.random() * 420,
          base: 1.2 + Math.random() * 2.2,
          fade: false,
          alpha: 1
        })
      }

      function step(now) {
        if (disposed) return
        raf = requestAnimationFrame(step)
        // 时间节流的状态复查（页面/主题/开关/路由切换）
        if (now - stateAt > 250) {
          stateAt = now
          updateState()
        }
        if (!enabled) return

        if (Date.now() - rectsAt > 300) refreshRects()

        const nowMs = performance.now()
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        ctx2d.clearRect(0, 0, canvas.width, canvas.height)
        ctx2d.globalCompositeOperation = dark ? "lighter" : "source-over"
        ctx2d.lineCap = "round"

        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i]
          const age = nowMs - p.born
          if (age >= p.life) { particles.splice(i, 1); continue }
          p.vx *= 0.93
          p.vy *= 0.93
          p.x += p.vx
          p.y += p.vy
          if (!p.fade && inExclude(p.x, p.y)) p.fade = true
          if (p.fade) {
            p.alpha *= 0.8
            if (p.alpha < 0.03) { particles.splice(i, 1); continue }
          }
          const t = age / p.life
          const alpha = (p.fade ? p.alpha : Math.pow(1 - t, 1.4)) * (dark ? 0.9 : 0.6)
          const size = p.base * (0.35 + 0.65 * (1 - t))
          const px = p.x * dpr
          const py = p.y * dpr
          // 短尾：沿速度反方向一条渐隐线段
          if (Math.hypot(p.vx, p.vy) > 0.25) {
            ctx2d.strokeStyle = dark
              ? `rgba(158,192,244,${(alpha * 0.5).toFixed(3)})`
              : `rgba(74,127,212,${(alpha * 0.45).toFixed(3)})`
            ctx2d.lineWidth = Math.max(0.6, size * dpr * 0.55)
            ctx2d.beginPath()
            ctx2d.moveTo(px, py)
            ctx2d.lineTo((p.x - p.vx * 6) * dpr, (p.y - p.vy * 6) * dpr)
            ctx2d.stroke()
          }
          const s = size * 3.2 * dpr
          ctx2d.globalAlpha = alpha
          ctx2d.drawImage(sprite, px - s / 2, py - s / 2, s, s)
          ctx2d.globalAlpha = 1
        }
      }

      canvas = document.createElement("canvas")
      canvas.setAttribute("data-dsh-aqua-meteor", "")
      canvas.style.cssText =
        "position:fixed;inset:0;z-index:6;pointer-events:none;display:none;"
      document.body.appendChild(canvas)
      ctx2d = canvas.getContext("2d")
      sprite = buildSprite()
      resize()
      window.addEventListener("resize", resize)
      window.addEventListener("mousemove", onMouseMove, { passive: true })
      refreshRects()
      updateState()
      raf = requestAnimationFrame(step)

      function dispose() {
        disposed = true
        cancelAnimationFrame(raf)
        window.removeEventListener("resize", resize)
        window.removeEventListener("mousemove", onMouseMove)
        if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas)
        canvas = null
        ctx2d = null
        particles.length = 0
        if (window.__dshAquaMeteor === api) delete window.__dshAquaMeteor
      }

      const api = { dispose }
      window.__dshAquaMeteor = api
      return dispose
    }

    // ---------- sync engine ----------
    let bootDone = false
    let lastFp = null

    async function pushLocal() {
      const local = readLocal()
      if (Object.keys(local).length === 0) return
      const snap = await fetchState()
      const marker = (local["dsh.ui-aqua.wallpaper"] || "").startsWith("idb:")
        ? local["dsh.ui-aqua.wallpaper"]
        : ""
      const needState = !snap || !snap.settings
        || fingerprint(snap.settings) !== fingerprint(local)
        || (snap.blobMarker || "") !== marker
      if (!needState) return
      await pushState({ settings: local, blobMarker: marker, updatedAt: Date.now() })
      if (marker) {
        const id = marker.slice(4)
        const blob = await idbGet(id)
        if (blob && typeof blob.size === "number") await pushBlob(blob)
      }
    }

    async function boot() {
      if (bootDone) return
      bootDone = true
      const local = readLocal()
      if (Object.keys(local).length === 0) {
        const snap = await fetchState()
        if (snap && snap.settings && Object.keys(snap.settings).length > 0) {
          writeLocal(snap.settings)
          const w = snap.settings["dsh.ui-aqua.wallpaper"] || ""
          if (w.startsWith("idb:") && snap.blobMarker === w) {
            const blob = await fetchBlob()
            if (blob) await idbPut(w.slice(4), blob)
          }
          lastFp = fingerprint(readLocal())
          location.reload()
          return
        }
      }
      lastFp = fingerprint(local)
      await pushLocal()
    }

    // ---------- UI polish: branding / new-session ripple / sidebar hover unify / panel unify / composer halo ----------
    const POLISH_STYLE_ID = "dsh-aqua-polish-styles"
    const BRAND_SOURCE = "DSH Local Build"
    const TITLE_BRAND = "DeepSeek Harness"
    // 侧边栏品牌名
    const SIDEBAR_BRAND = "DSH"
    const RIPPLE_COLOR = "126,158,232"

    function installPolishStyles() {
      document.getElementById(POLISH_STYLE_ID)?.remove()
      const style = document.createElement("style")
      style.id = POLISH_STYLE_ID
      style.textContent = [
        // #2 新对话按钮悬停波浪光晕：JS 给按钮挂 .dsh-polish-new-session，伪元素双环错峰扩散
        `@keyframes dsh-polish-newripple{0%{opacity:.7;box-shadow:0 0 0 1px rgba(${RIPPLE_COLOR},.55)}70%{opacity:.3}100%{opacity:0;box-shadow:0 0 0 34px rgba(${RIPPLE_COLOR},0)}}`,
        `.dsh-polish-new-session{position:relative}`,
        `.dsh-polish-new-session::before,.dsh-polish-new-session::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;box-shadow:0 0 0 1px rgba(${RIPPLE_COLOR},0)}`,
        `.dsh-polish-new-session:hover::before{animation:dsh-polish-newripple 1.6s cubic-bezier(.22,.61,.36,1) infinite}`,
        `.dsh-polish-new-session:hover::after{animation:dsh-polish-newripple 1.6s cubic-bezier(.22,.61,.36,1) .8s infinite}`,
        // #6 输入框光晕：fixed 定位元素，JS 从锚点容器（active=带 stats 的 inputbar / hero=输入卡片）
        // 每 500ms 同步几何与圆角，弧形与尺寸始终跟随容器（含输入变高、相位切换）
        `@keyframes dsh-polish-halo-in{0%{opacity:0;box-shadow:0 0 0 0 rgba(${RIPPLE_COLOR},0)}100%{opacity:1;box-shadow:0 0 0 18px rgba(${RIPPLE_COLOR},.12),0 0 46px 14px rgba(${RIPPLE_COLOR},.16)}}`,
        `.dsh-polish-halo{position:fixed;z-index:7;pointer-events:none;opacity:0;outline:1px solid rgba(${RIPPLE_COLOR},0);box-shadow:0 0 0 18px rgba(${RIPPLE_COLOR},.12),0 0 46px 14px rgba(${RIPPLE_COLOR},.16);transition:opacity .35s ease}`,
        `.dsh-polish-halo.on{opacity:1;outline-color:rgba(${RIPPLE_COLOR},.3);animation:dsh-polish-halo-in 2.6s cubic-bezier(.16,.84,.44,1)}`,
        // #3 四面板入口：磨砂芯片底 + 下压内高光 + 悬停/激活光晕（照抄 aqua 侧边栏玻璃配方）
        `[data-dsh-mnemon-entry],[data-dsh-automation-entry],[data-dsh-cost-panel-entry],[data-dsh-skills-panel-entry],[data-dsh-restart-entry]{background:color-mix(in srgb,#fff 20%,transparent);border:1px solid rgba(19,45,83,.14);backdrop-filter:blur(4px);box-shadow:inset 0 1px rgba(255,255,255,.4);transition:background-color .12s ease,color .12s ease,box-shadow .12s ease,border-color .12s ease}`,
        `body[data-ds-dark-theme] [data-dsh-mnemon-entry],body[data-ds-dark-theme] [data-dsh-automation-entry],body[data-ds-dark-theme] [data-dsh-cost-panel-entry],body[data-ds-dark-theme] [data-dsh-skills-panel-entry],body[data-ds-dark-theme] [data-dsh-restart-entry]{background:color-mix(in srgb,#363a46 60%,transparent);border-color:rgba(148,180,220,.2);box-shadow:inset 0 1px rgba(255,255,255,.07)}`,
        `[data-dsh-mnemon-entry]:hover,[data-dsh-automation-entry]:hover,[data-dsh-cost-panel-entry]:hover,[data-dsh-skills-panel-entry]:hover,[data-dsh-restart-entry]:hover{background:color-mix(in srgb,#fff 30%,transparent)!important;color:var(--dsw-alias-label-primary)!important;box-shadow:0 0 12px rgba(${RIPPLE_COLOR},.25),inset 0 0 0 1px rgba(148,180,220,.35),inset 0 1px rgba(255,255,255,.4)}`,
        `body[data-ds-dark-theme] [data-dsh-mnemon-entry]:hover,body[data-ds-dark-theme] [data-dsh-automation-entry]:hover,body[data-ds-dark-theme] [data-dsh-cost-panel-entry]:hover,body[data-ds-dark-theme] [data-dsh-skills-panel-entry]:hover,body[data-ds-dark-theme] [data-dsh-restart-entry]:hover{background:color-mix(in srgb,#3f4450 72%,transparent)!important;box-shadow:0 0 12px rgba(${RIPPLE_COLOR},.32),inset 0 0 0 1px rgba(148,180,220,.42),inset 0 1px rgba(255,255,255,.08)}`,
        `[data-dsh-mnemon-entry][data-active="true"],[data-dsh-automation-entry][data-active="true"],[data-dsh-cost-panel-entry][data-active="true"],[data-dsh-skills-panel-entry][data-active="true"],[data-dsh-restart-entry][data-active="true"]{background:var(--dsw-alias-state-business-tertiary)!important;color:var(--dsw-alias-state-business-primary)!important;box-shadow:0 0 14px rgba(${RIPPLE_COLOR},.28),inset 0 0 0 1px rgba(148,180,220,.4),inset 0 1px rgba(255,255,255,.08)}`,
        // #4 记忆系统面板不再全屏：约束到对话列（与三兄弟同区域），x 由 JS 变量驱动
        `html[data-dsh-mnemon-active] [data-dsh-mnemon-view]{left:var(--dsh-polish-col-x,280px);right:0;width:auto}`,
        // #5 三兄弟面板标题栏：布局压缩成记忆系统 masthead 同款单行条；玻璃质感交给样式扩展
        //（aqua 的 header 规则统一渲染）。面板背景保持插件原样（实心底色）。
        `.dsh-automation-shell,.dsh-costpanel-shell,.dsh-skillspanel-shell{padding-top:0}`,
        `.dsh-automation-header,.dsh-costpanel-header,.dsh-skillspanel-header{box-sizing:border-box;display:flex;align-items:center;gap:14px;min-height:50px;max-width:none;border-radius:20px;margin:12px 16px 14px;padding:6px 14px;transition:box-shadow .18s ease,border-color .18s ease}`,
        `.dsh-automation-heading,.dsh-costpanel-heading,.dsh-skillspanel-heading{display:flex;align-items:center;gap:10px;min-width:0;flex:1}`,
        `.dsh-automation-logo,.dsh-costpanel-logo,.dsh-skillspanel-logo{width:32px;height:32px;border-radius:9px}`,
        `.dsh-automation-logo svg,.dsh-costpanel-logo svg,.dsh-skillspanel-logo svg{width:17px;height:17px}`,
        `.dsh-automation-heading>div,.dsh-costpanel-heading>div,.dsh-skillspanel-heading>div{display:flex;align-items:baseline;gap:8px;min-width:0;flex:1}`,
        `.dsh-automation-heading h1,.dsh-costpanel-heading h1,.dsh-skillspanel-heading h1{margin:0;font-size:15px;line-height:20px;white-space:nowrap}`,
        `.dsh-automation-kicker,.dsh-costpanel-kicker,.dsh-skillspanel-kicker{font-size:9px;line-height:14px;flex:none}`,
        `.dsh-automation-heading p,.dsh-costpanel-heading p,.dsh-skillspanel-heading p{flex:1;margin:0;font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}`,
        `.dsh-automation-header:hover,.dsh-costpanel-header:hover,.dsh-skillspanel-header:hover{border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 42%,var(--dsw-alias-border-l2));box-shadow:inset 0 1px #ffffff80,0 0 18px rgba(${RIPPLE_COLOR},.36),0 10px 34px #132d5329}`,
        `body[data-ds-dark-theme] .dsh-automation-header:hover,body[data-ds-dark-theme] .dsh-costpanel-header:hover,body[data-ds-dark-theme] .dsh-skillspanel-header:hover{box-shadow:inset 0 1px #ffffff12,0 0 18px rgba(${RIPPLE_COLOR},.3),0 8px 30px #02060e52}`,
      ].join("\n")
      document.head.append(style)
      const guard = new MutationObserver(() => {
        if (!style.isConnected) document.head.append(style)
      })
      guard.observe(document.head, { childList: true })
      return () => { guard.disconnect(); style.remove() }
    }

    // #1 品牌文案：浏览器标题 + 侧边栏品牌行 → DeepSeek Harness
    function startBranding() {
      const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      const srcRe = new RegExp(esc(BRAND_SOURCE), "g")
      const fixTitle = () => {
        const t = document.title
        if (t.includes(BRAND_SOURCE)) document.title = t.replace(srcRe, TITLE_BRAND)
      }
      const fixBrandText = () => {
        const slot = document.querySelector('[data-slot="sidebar.brand.name"]')
        if (!slot) return
        for (const span of slot.querySelectorAll("span")) {
          if ((span.textContent || "").trim() === BRAND_SOURCE) span.textContent = SIDEBAR_BRAND
        }
      }
      fixTitle()
      fixBrandText()
      const titleObs = new MutationObserver(fixTitle)
      const titleEl = document.querySelector("head title")
      if (titleEl) titleObs.observe(titleEl, { childList: true, characterData: true, subtree: true })
      let scheduled = false
      const bodyObs = new MutationObserver(() => {
        if (scheduled) return
        scheduled = true
        requestAnimationFrame(() => {
          scheduled = false
          fixTitle()
          fixBrandText()
        })
      })
      bodyObs.observe(document.documentElement, { childList: true, subtree: true })
      return () => { titleObs.disconnect(); bodyObs.disconnect() }
    }


    // #2 新对话按钮波浪光晕：给按钮挂标记类（不用 :has/aria 选择器，规避兼容与结构变化）
    function startNewSessionRipple() {
      const doc = document
      function mark() {
        for (const b of doc.querySelectorAll('button[aria-label="New session"]')) {
          if (!b.querySelector("[data-slot]")) b.classList.add("dsh-polish-new-session")
        }
      }
      mark()
      const obs = new MutationObserver(() => mark())
      obs.observe(doc.body, { childList: true, subtree: true })
      return () => obs.disconnect()
    }

    // #6 输入框光标光晕：fixed 元素 + JS 同步几何/圆角——锚定「可见胶囊容器」：
    // 活动会话=带 stats 的 inputbar（24px 玻璃胶囊），新对话页=输入卡片。
    // textarea 聚焦（光标出现）→ 2.6s 均匀晕开 → 保持；失焦（光标消失）→ 淡出。
    function startComposerHalo() {
      const doc = document
      let halo = null
      const anchorOf = () => {
        const bar = doc.querySelector("[data-dsh-inputbar]")
        if (bar && bar.querySelector("[data-dsh-stats]")) return bar
        return doc.querySelector("[data-composer-card]")
      }
      const removeHalo = () => { if (halo) { halo.remove(); halo = null } }
      function place() {
        const anchor = anchorOf()
        if (!anchor) { removeHalo(); return }
        const r = anchor.getBoundingClientRect()
        const ta = doc.querySelector("[data-composer-card] textarea")
        const on = !!ta && doc.activeElement === ta
        if (r.width < 40 || r.height < 40 || !on) {
          if (halo) halo.classList.remove("on")
          return
        }
        if (!halo) {
          halo = doc.createElement("div")
          halo.className = "dsh-polish-halo"
          doc.body.append(halo)
        }
        halo.style.left = `${r.left.toFixed(1)}px`
        halo.style.top = `${r.top.toFixed(1)}px`
        halo.style.width = `${r.width.toFixed(1)}px`
        halo.style.height = `${r.height.toFixed(1)}px`
        halo.style.borderRadius = getComputedStyle(anchor).borderRadius || "24px"
        halo.classList.add("on")
      }
      const onFocusIn = () => place()
      const onFocusOut = () => {
        const ta = doc.querySelector("[data-composer-card] textarea")
        if (ta && doc.activeElement === ta) return
        if (halo) halo.classList.remove("on")
      }
      doc.addEventListener("focusin", onFocusIn, true)
      doc.addEventListener("focusout", onFocusOut, true)
      // 几何跟随（输入变高/窗口缩放/相位切换）+ 隐藏兜底
      const iv = window.setInterval(place, 500)
      const onResize = () => place()
      window.addEventListener("resize", onResize)
      return () => {
        doc.removeEventListener("focusin", onFocusIn, true)
        doc.removeEventListener("focusout", onFocusOut, true)
        window.removeEventListener("resize", onResize)
        clearInterval(iv)
        removeHalo()
      }
    }

    // #4 对话列 x 偏移同步：读 frame 网格第一轨（宽侧边栏 280px / 折叠 56px），驱动 mnemon 面板左缘
    function syncColOffset() {
      const frame = document.querySelector("[data-dsh-frame]")
      const first = frame ? (frame.style.gridTemplateColumns || "").split(/\s+/)[0] : ""
      const v = /^\d+px$/.test(first) ? first : "280px"
      document.documentElement.style.setProperty("--dsh-polish-col-x", v)
    }
    function startColSync() {
      syncColOffset()
      const iv = window.setInterval(syncColOffset, 2000)
      window.addEventListener("resize", syncColOffset)
      return () => { clearInterval(iv); window.removeEventListener("resize", syncColOffset) }
    }

    function startUiPolish() {
      const stopStyles = installPolishStyles()
      const stopBranding = startBranding()
      const stopRipple = startNewSessionRipple()
      const stopHalo = startComposerHalo()
      const stopCol = startColSync()
      return () => {
        stopStyles()
        stopBranding()
        stopRipple()
        stopHalo()
        stopCol()
      }
    }

    function apply() {
      void boot()
      const syncTimer = setInterval(async () => {
        const local = readLocal()
        const fp = fingerprint(local)
        if (Object.keys(local).length === 0) {
          // 空态：重试拉取（覆盖"先开页面后登录"的时序——登录成功后轮询补拉）
          const snap = await fetchState()
          if (snap && snap.settings && Object.keys(snap.settings).length > 0) {
            writeLocal(snap.settings)
            const w = snap.settings["dsh.ui-aqua.wallpaper"] || ""
            if (w.startsWith("idb:") && snap.blobMarker === w) {
              const blob = await fetchBlob()
              if (blob) await idbPut(w.slice(4), blob)
            }
            lastFp = fingerprint(readLocal())
            location.reload()
          }
          return
        }
        if (fp !== lastFp) {
          lastFp = fp
          void pushLocal()
        }
      }, 5000)
      const stopMeteor = startMeteor()
      const stopPolish = startUiPolish()
      return () => {
        clearInterval(syncTimer)
        stopMeteor()
        stopPolish()
      }
    }

    return { apply, inject: [] }
  }
})
