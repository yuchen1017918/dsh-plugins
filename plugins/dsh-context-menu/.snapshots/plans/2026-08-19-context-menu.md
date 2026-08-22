# 计划：dsh-context-menu — DSH Web 右键弹出菜单插件

## 目标
纯 client wrapper 插件：在 DSH Web UI 里拦截 `contextmenu` 事件，弹出与 DSH 主题一致的自定义右键菜单。

## 菜单面（v1）
1. 聊天消息行 `[data-chat-anchor-key]`（user/assistant/steering/tool 等）：
   - 复制文本（DOM 渲染后文本）
   - 复制 Markdown（assistant 原始 markdown 源文本，来自节点数据）
   - 引用到输入框（原文加 `> ` 前缀插入 composer textarea）
   - 从此处分支（assistant/turn-tail，`ctx.sessions.fork({sessionId, atSeq, increaseTitle:true})` 后 `open(childId)`，镜像内置 forkAt 行为）
   - 复制消息 ID（node key + anchorSeq，便于调试反馈）
2. 侧栏会话行 `[role="treeitem"]`（标题与 byId.displayTitle 匹配解析 sessionId，匹配失败不劫持）：
   - 打开会话（`ctx.sessions.open`）
   - 从此会话分支（blank 会话禁用）
   - 复制会话 ID
3. 对话列空白处：复制当前会话 ID。

## 关键决策（已验证）
- 运行中的 DSH 直接用本 checkout 源码（tsx/esm），故源码即运行时真相。
- 消息节点：`data-chat-anchor-key` → SessionFace(`ctx.sessions.scope(id)`+`sessionOf`) 的 `snapshot.chat.nodes.get(key)` → `{kind, anchorSeq, data}`；user data.content 是 ContentBlock[]，assistant data.blocks 是 AssistantBlock[]。
- fork 镜像内置实现（ui-conversation apply.ts:417）。
- 选中文本时不劫持（保留原生菜单复制选区）。
- 菜单样式复用 DSH 设计令牌（--dsw-specific-menu / --dsw-alias-border-inverted / --dsw-shadow-lv3 / --dsw-alias-label-primary / --dsw-alias-interactive-bg-hover），z-index 1200。
- textarea 受控组件：插入用原生 value setter + dispatch input（React onChange 可感知）。

## 部署链
build.mjs（tsc 类型 + esbuild host/client 双 bundle）→ rsync 到 dsh-context-menu-install1 → `dsh plugin add file:` → 宿主重启（新 insert 行 + 新插件模块代码必须重启）。

## v2 增量（2026-08-20）：选中文本浮动工具栏
- selection-toolbar.ts：selectionchange 监听 → 选区在对话列内（data-chat-flow/data-conversation-scroll，排除 textarea/input）且有有效 rect → 在选区末尾上方弹「复制/引用」小工具栏（下方无空间则翻到下方）。
- pointerdown 于工具栏上 preventDefault 保选区；复制后工具栏保留、引用后清选区并关闭；Escape/滚动隐藏，scrollend 重新评估。
- 更新机制（已从源码验证，无需宿主重启）：client-hmr 主机侧每 500ms stat 轮询各 graph row 的 clientPath（= profile node_modules 内的 lib/client.js），变更→rebuilt(id)→rev 变→SSE /plugins/events 广播→浏览器侧 invalidate+teardown+rematerialize 原位换 fiber。故只需更新 node_modules 中的 client.js 即可热生效（无需重启、无需刷新页面）。

## v2 验收（2026-08-20）
用户实测：选中消息文字弹出「复制/引用」工具栏 ✅。热更新全链路（stat 轮询→rehash→SSE→浏览器换 fiber）实测验证通过，无宿主重启、无页面刷新。

## v3 增量（2026-08-20）：用户消息「修改」按钮
- 官方无 user-message actions slot（slots.ts 只有 conversation.chat.assistant-actions，MessageIconActions 的 extraActions 仅 assistant/turn-tail 用）→ DOM 注入。
- 样式完全模仿官方：复用复制按钮的 hashed className + 官方 IconEditOutline16 的 path（ui-primitives/icons/index.tsx:323）。
- 语义（append-only 日志下唯一诚实实现）：fork 于该消息（increaseTitle）→ open 子会话 → 用官方权威路径 ctx.conversation.input.for(scope(childId)).setDraft(原文) 预填 composer（shell 经 binding 惰性创建，setDraft 先于 mount 也保留）→ 用户改完发送，子会话重新生成。轮询 40×75ms 等 binding；失败降级剪贴板。
- 注入点：user row（data-chat-flow-kind="user"）内 [class*="actions"] 条的复制按钮之后；MutationObserver 自愈 React 重渲染；HMR 重应用先 strip 旧按钮（data-dsh-edit-btn 标记）。
- 修改按钮点击时 turn 仍在跑 → fork 抛错 → toast 分支失败（与内置一致）。

## v4 重做（2026-08-20）：「修改」改为会话内原地编辑框（用户反馈：不要新建会话）
- 后端确认无历史消息改写 API（session.updateQueue 的 edit 只作用于待处理队列项）→ 纯客户端实现。
- 交互：点修改 → 气泡原位换成编辑框（标题行=◀▶版本箭头+「已修改n次 · vX/Y」，textarea，底行=取消/发送；Enter 发送、Shift+Enter 换行）；◀回旧版本、▶到修改后版本；发送=官方 scoped ctx.conversation.send(text) 在同会话追加新消息（append-only 日志下唯一诚实改写），原消息保留「已修改n次」徽标。
- 版本历史 localStorage（key=sessionId|nodeKey，cap 20，跨会话不串）；编辑状态进模块 Map，React 重渲染由 MutationObserver syncRow 自愈重挂（草稿不丢）；切会话再回来也能恢复。
- 坑修复：states Map 须按 sessionId|key 复合键（node key 仅会话内唯一）；hideEditBox 不能对 document.body 兜底（会清全页 inline display）。
