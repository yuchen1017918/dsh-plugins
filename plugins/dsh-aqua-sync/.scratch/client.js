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
      return () => {
        clearInterval(syncTimer)
        stopMeteor()
      }
    }

    return { apply, inject: [] }
  }
})
