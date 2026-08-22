# dsh-approval-timeout 插件构建计划（2026-08-17）

## 目标
修复 bug 族 #1471/#2105/#790/#646：审批弹窗不出现/answerer 无超时时，工具调用无限挂起。
方案：独立插件注册一个 prepend 的最终 fail-closed answerer，对下游 answerer 链（web/ACP）做超时竞速，超时返回 `'unavailable'` 并落盘台账。

## 已验证的机制（源码证据）
1. `approval/request` 是 waterfall 事件，签名 `(req, next) => Promise<ApprovalOutcome>`；终点默认 `'unavailable'`（fail-closed）。
2. 结果词汇表：`allowed-once | rejected | cancelled | unavailable`。
3. cordis `ctx.on(name, fn, { prepend: true })`：unshift 到 hook 列表头部。
4. `scopeTarget` 过滤器：未打 scope 标签的 root 监听器一律放行（`tag === undefined → true`）→ 挂在 root 的 prepend 监听器会排在 apiproxy web answerer（`packages/host/apiproxy/src/api-proxy.ts:1422`）之前，对所有 agent 生效。
5. `decide()` 已自行竞速 `req.signal` → `cancelled`，我们的监听器无需处理取消，但仍监听 signal 释放计时器。

## 设计
- `ctx.on('approval/request', handler, { prepend: true })`：竞速 `next()` 与 `timeoutMs` 计时器。
  - next() 先返回 → 原样透传（人类正常审批不受影响）。
  - 超时 → 返回 `'unavailable'`（诚实 fail-closed，区别于误报"用户拒绝"），写入 JSONL 台账 + `ctx.logger.warn`。
  - signal abort → 返回 `'cancelled'`，清理计时器。
- 台账（零依赖 JSONL append）：`ts / outcome / toolName / callId / reason / sessionId / timeoutMs`，路径可配，默认 `~/.dsh/approval-timeout/ledger.jsonl`。
- Config：`timeoutMs`（默认 300000）、`ledgerPath`、`enabled`（默认 true）。

## 步骤
1. [x] 验证 seam（完成）
2. [x] 建仓库骨架 package.json / index.js / src/ / tests/
3. [x] node:test 单测 13/13 全绿：透传、超时、取消、台账落盘、异常 next、迟到丢弃
4. [x] pnpm install（link: 依赖）+ cordis.patch.yml 插行
5. [~] 激活：实测确认 watch-only HMR 不热挂载新 insert 行（宿主日志/台账目录无证据，dsh-restart4.sh 注释原文同证），需用户跑 `~/workspace/dsh-restart4.sh` 重启宿主（会中断当前 GUI 会话）。重启后验证：`ls ~/.dsh/approval-timeout/` 出现即挂载成功。
   - 注意：并行会话正在持续编辑 cordis.patch.yml（今天 qqbot 段落多次变更），重启前先确认 approval-timeout 行仍在文件内。

## 交付物
- workspace/dsh-approval-timeout/（零运行时依赖 ESM 插件，风格对齐 dsh-gateway-essentials）
- web profile: package.json `link:` 依赖 + cordis.patch.yml `insert` 行
