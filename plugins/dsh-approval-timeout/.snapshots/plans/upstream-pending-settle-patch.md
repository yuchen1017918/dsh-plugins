# 上游建议补丁：审批 decided 后让 apiproxy 自动 settle pending（弹窗残留修复）

## 缺陷（2026-08-20 实测）
`dsh-approval-timeout` 超时 fail-closed 后，apiproxy 的 pendingApprovals 表无入口 settle：
只有 ①客户端 respond（api-proxy.ts:3702）②abort ③网关销毁 三条路径。
`approval/resolved` 帧不广播 → 前端弹窗残留，刷新才消失。

## 修复正路（一行监听，建议提上游）
文件：`packages/host/apiproxy/src/api-proxy.ts`
位置：apply 内 `ctx.on('session/event', ...)`（约 1350 行）附近新增：

```ts
ctx.on('session/event', (session, event) => {
  if (event.type !== 'approval/decided') return
  for (const [rpcId, pending] of pendingApprovals) {
    if (pending.sessionId !== session.id || pending.approvalId !== event.data.id) continue
    pendingApprovals.delete(rpcId)
    pending.resolve(event.data.outcome)
    broadcast({ type: 'approval/resolved', sessionId: pending.sessionId, approvalId: event.data.id, outcome: event.data.outcome })
  }
})
```

要点（对照源码语义）：
- `settle()` 原实现（1468 行）先 `pendingApprovals.delete` 防双结算、再广播、再 resolve——上面对齐该顺序。
- `session/event` 事件 payload 签名：`(session: Session, event: SessionEvent)`，同文件 1350 行已有先例。
- 对不存在 pending 的 decided（如 headless 会话）循环自然空转，零副作用。
- 这样修复后：任何 answerer（含本插件超时、未来其它最终应答者）产出的 decided 都会即时关窗，语义与审计一致（outcome 原样广播）。

## 为什么插件侧修不了（穷举结论）
- pendingApprovals 表、muxQueues、requestedFrame 的 rpcId 均为 apiproxy 私有。
- `req.signal` 即 `exec.signal`（tool-bash/src/index.ts:232）——abort 它会：①decide() race 记 `cancelled` 覆盖 `unavailable`（审计失真）②可能中止工具调用载体。不可用。
- 前端 `approval/resolved` 只用于关窗（client/runtime/src/client/sessions/session.ts:493），不展示 outcome——上面的 patch 广播任意 outcome 均安全。

## 本插件当前行为（无此 patch 时）
- fail-closed、审计、台账全部正确；仅弹窗残留（无害，刷新即消）。
