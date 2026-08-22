/**
 * dsh-voice — client half (browser bundle, __ModuleLoader__ format).
 *
 * 在对话框工具栏（Workspace / 权限模式 / 模型 那一行）最左侧注入麦克风按钮：
 *  - 优先 Web Speech（SpeechRecognition/webkitSpeechRecognition，zh-CN）实时听写，
 *    停止后把转写文本追加进输入框草稿（conversation.input.shell(id).setDraft 权威路径，
 *    无会话时降级为原生 textarea fill）；
 *  - 浏览器不支持或识别出错时，自动切换为 MediaRecorder 录音，停止后保存音频文件。
 *
 * 按钮由 MutationObserver 自愈：React 重渲染丢节点时原位重插。
 */
window.__ModuleLoader__.load({
  id: "@dsh-external/dsh-voice",
  factory: () => {
    const STYLE_ID = "dsh-voice-styles"
    const LANG = "zh-CN"
    const MIC_ICON = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="6" y="2" width="4" height="8" rx="2" stroke="currentColor" stroke-width="1.4"/><path d="M3.5 7.5V8a4.5 4.5 0 0 0 9 0V7.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M8 12.5V14.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>'

    let btn = null
    let mode = "auto" // auto | speech | file
    let recording = false
    let rec = null
    let finalText = ""
    let mediaRec = null
    let stream = null
    let chunks = []

    function installStyles() {
      document.getElementById(STYLE_ID)?.remove()
      const style = document.createElement("style")
      style.id = STYLE_ID
      style.textContent = [
        `.dsh-voice-btn{display:inline-flex;width:32px;height:32px;flex:none;align-items:center;justify-content:center;padding:0;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;transition:background .12s ease,border-color .12s ease,color .12s ease}`,
        `.dsh-voice-btn:hover{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-state-business-primary)}`,
        `.dsh-voice-btn[data-dsh-voice-state="recording"]{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 42%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 12%,transparent);color:var(--dsw-alias-state-error-primary)}`,
        `.dsh-voice-btn[data-dsh-voice-state="recording"] svg{animation:dsh-voice-pulse 1.2s ease-in-out infinite}`,
        `.dsh-voice-btn[data-dsh-voice-state="error"]{color:var(--dsw-alias-state-error-primary)}`,
        `@keyframes dsh-voice-pulse{0%,100%{opacity:1}50%{opacity:.3}}`,
      ].join("\n")
      document.head.append(style)
      return () => style.remove()
    }

    function setState(state) {
      if (!btn) return
      btn.setAttribute("data-dsh-voice-state", state)
      if (state === "recording") {
        btn.setAttribute("title", "正在录音，再次点击停止")
      } else if (state === "error") {
        btn.setAttribute("title", mode === "file" ? "麦克风不可用（权限或设备问题）" : "语音识别不可用，已切换为录音保存文件")
      } else {
        btn.setAttribute("title", mode === "file" ? "语音输入（录音保存文件）" : "语音输入（点击录音）")
      }
    }

    function textareaFill(text) {
      const ta = document.querySelector("[data-composer-card] textarea")
      if (!ta) return
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set
      if (setter !== undefined) setter.call(ta, text)
      else ta.value = text
      ta.dispatchEvent(new Event("input", { bubbles: true }))
      ta.focus()
    }

    /** 追加转写文本到当前草稿（shell 权威路径，失败回退原生 textarea）。 */
    function appendToDraft(ctx, text) {
      const t = text.trim()
      if (!t) return
      const ta = document.querySelector("[data-composer-card] textarea")
      const draft = ta ? ta.value : ""
      const merged = draft ? `${draft} ${t}` : t
      const id = ctx.sessions.list.getSnapshot().current
      if (id !== undefined) {
        try {
          ctx.conversation.input.shell(id).setDraft(merged)
          return
        } catch (_) { /* fall through */ }
      }
      textareaFill(merged)
    }

    // ---------- Web Speech ----------
    function startSpeech(ctx) {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition
      if (!SR) {
        mode = "file"
        void startFile()
        return
      }
      finalText = ""
      rec = new SR()
      rec.lang = LANG
      rec.continuous = true
      rec.interimResults = true
      rec.onresult = (ev) => {
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const r = ev.results[i]
          if (r.isFinal) finalText += r[0].transcript
        }
      }
      rec.onerror = () => {
        const hadText = finalText.trim().length > 0
        stopSpeech()
        if (hadText) {
          appendToDraft(ctx, finalText)
          finalText = ""
          return
        }
        // 识别通道不可用 → 后续点击改走录音文件模式
        mode = "file"
        setState("error")
        window.setTimeout(() => { if (!recording) setState("idle") }, 2200)
      }
      rec.onend = () => {
        recording = false
        if (finalText.trim().length > 0) appendToDraft(ctx, finalText)
        finalText = ""
        rec = null
        setState("idle")
      }
      recording = true
      try {
        rec.start()
        setState("recording")
      } catch (_) {
        recording = false
        mode = "file"
        setState("error")
      }
    }

    function stopSpeech() {
      if (rec) {
        try { rec.stop() } catch (_) { /* onend 不会触发时手动收尾 */ }
      }
    }

    // ---------- MediaRecorder ----------
    async function startFile() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      } catch (_) {
        recording = false
        setState("error")
        window.setTimeout(() => { if (!recording) setState("idle") }, 2200)
        return
      }
      chunks = []
      mediaRec = new MediaRecorder(stream)
      mediaRec.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data) }
      mediaRec.onstop = () => {
        recording = false
        const mime = mediaRec.mimeType || "audio/webm"
        const blob = new Blob(chunks, { type: mime })
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `dsh-voice-${new Date().toISOString().replace(/[:.]/g, "-")}.${mime.includes("ogg") ? "ogg" : "webm"}`
        document.body.append(a)
        a.click()
        a.remove()
        window.setTimeout(() => URL.revokeObjectURL(url), 10000)
        if (stream) { stream.getTracks().forEach(t => t.stop()) }
        stream = null
        mediaRec = null
        chunks = []
        setState("idle")
      }
      recording = true
      mediaRec.start()
      setState("recording")
    }

    function stopFile() {
      if (mediaRec && mediaRec.state !== "inactive") {
        try { mediaRec.stop() } catch (_) { /* noop */ }
      }
    }

    function onToggle(ctx) {
      if (recording) {
        if (mode === "file") stopFile()
        else stopSpeech()
        return
      }
      if (mode === "file") void startFile()
      else startSpeech(ctx)
    }

    /** 注入按钮到工具栏（Commands + 按钮之前 = 同一行最左侧）。 */
    function syncButton(ctx) {
      const anchor = document.querySelector("[data-composer-card] [data-dsh-add]")
      if (!anchor) return
      if (btn === null || !btn.isConnected) {
        btn = document.createElement("button")
        btn.type = "button"
        btn.className = "dsh-voice-btn"
        btn.setAttribute("aria-label", "Voice input")
        btn.setAttribute("aria-pressed", "false")
        btn.innerHTML = MIC_ICON
        btn.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); onToggle(ctx) })
        setState("idle")
      }
      if (btn.previousElementSibling === anchor || btn.nextElementSibling !== anchor) {
        anchor.parentElement?.insertBefore(btn, anchor)
      }
    }

    function apply(ctx) {
      const stopStyles = installStyles()
      syncButton(ctx)
      const observer = new MutationObserver(() => syncButton(ctx))
      observer.observe(document.body, { childList: true, subtree: true })
      const stopRecording = () => {
        if (recording) {
          if (mode === "file") stopFile()
          else stopSpeech()
        }
        if (stream) stream.getTracks().forEach(t => t.stop())
      }
      return () => {
        observer.disconnect()
        stopRecording()
        btn?.remove()
        stopStyles()
      }
    }

    return { apply, inject: ["sessions", "conversation", "workspaces"] }
  }
})
