# SNAPSHOT — dsh-qq-sender（2026-08-17）

## 状态：✅ 代码交付 + 生产热加载完成；待用户会话内工具验收

## 交付物（/home/yuchen_wang/workspace/dsh-qq-sender/）
- index.js — Cordis 入口：provide 'qq-sender' 服务 + qq_send_message 工具 + 台账恢复订阅
- src/sender.js — QQSender：REST-only QQBot（不 start()=不抢 WS）+ 台账记账/销账 + authz 鉴权
- tests/sender.test.mjs — 8 单测全绿（mock QQBot）

## 关键设计决策
1. QQBot 构造只建 REST/Token 层，start() 才连 WS → 纯发送不跟 dsh-qqbot 抢网关连接（已验证：13:57 真实主动消息送达用户 QQ，返回 msg id）
2. 台账集成：record→attempting→delivered/failed；authz 拒绝=确定性 failed 非静默丢
3. 订阅 gateway-ledger/recovered 重投 ♻️
4. 鉴权复用 gateway-authz（生产已配 qqbot.allowedUsers=[openid]）

## 生产配置（cordis.patch.yml）
- qq-sender 行：appId/appSecret/defaultTarget=openid
- gateway-essentials 行补 authz.platforms.qqbot.allowedUsers

## 本次踩坑（新增）
1. **改 cordis.patch.yml 必须原子写**（tempfile+os.replace）：open('w') 先截断，live watcher 读到半截文件 → dsh-qqbot 以无凭据状态 re-apply → 僵尸扫码流程刷屏直到宿主重启（纯噪音，不影响 Bot 连接）。历史 QR 刷屏即此因。
2. 日志 web.log 会被截断重写（机制未明，16KB/176 行），排查时以当前文件为准。

## 验收方式（待用户执行）
新开 DSH web 会话 → "用 qq_send_message 给 owner 发：xxx" → QQ 收到即通过
