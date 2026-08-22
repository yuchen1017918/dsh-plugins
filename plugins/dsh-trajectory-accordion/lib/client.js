/**
 * dsh-trajectory-accordion — client half (browser bundle, __ModuleLoader__ format).
 *
 * 会话轨迹中的工具调用卡片与思考块是 `[data-expandable="true"][role="button"][aria-expanded]`
 * 的 disclosure 行（React 拥有展开状态）。本插件把整条会话流变成手风琴：
 * 展开一个工具调用/思考块时，自动收起其余已展开的行（展开下一个、收起上一个）。
 *
 * 实现：MutationObserver 监听 aria-expanded 属性变化（React 提交后才触发，天然晚于
 * 点击处理器，避免「读旧状态」竞态）；某行变为 true 时，程序化点击其余已展开行收起。
 */
window.__ModuleLoader__.load({
  id: "@dsh-external/dsh-trajectory-accordion",
  factory: () => {
    const EXPANDABLE = '[data-expandable="true"][role="button"][aria-expanded]'

    let collapsing = false

    function onMutations(muts) {
      if (collapsing) return
      const became = []
      for (const m of muts) {
        const el = m.target
        if (el instanceof HTMLElement && el.matches(EXPANDABLE) && el.getAttribute("aria-expanded") === "true") {
          became.push(el)
        }
      }
      if (became.length === 0) return
      const opened = became[became.length - 1]
      const others = Array.from(document.querySelectorAll(EXPANDABLE)).filter(
        el => el !== opened && el.getAttribute("aria-expanded") === "true"
      )
      if (others.length === 0) return
      collapsing = true
      try {
        for (const el of others) el.click()
      } finally {
        // React 对程序化 click 的提交也走 observer；给一帧余量后放行
        requestAnimationFrame(() => { collapsing = false })
      }
    }

    function apply() {
      const observer = new MutationObserver(onMutations)
      observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["aria-expanded"] })
      return () => observer.disconnect()
    }

    return { apply, inject: [] }
  }
})
