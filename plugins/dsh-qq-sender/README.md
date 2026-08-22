# dsh-qq-sender

DSH 插件：给 agent 提供**主动向 QQ 私聊发送消息**的能力。

配合 `dsh-qqbot`（应答式聊天）与 `dsh-gateway-essentials`（台账+鉴权）组成完整 QQ 网关：

```
入站：QQ 用户 → dsh-qqbot（白名单）→ agent
出站：agent 工具 qq_send_message → 鉴权 → 台账记账 → REST 发送 → 销账
崩溃：sweep 认领 → ♻️ 标记重投
```

## 设计要点

- **REST-only**：复用 `@tencent-connect/qqbot-nodejs` 的 QQBot，但**不调用 `start()`**——只建 API/Token 层，不与 dsh-qqbot 的 WebSocket 网关抢连接（已实测：同凭据双实例互不干扰）
- **台账集成**（dsh-gateway-essentials 可选）：每次发送走 `pending → attempting → delivered/failed`；宿主崩溃后 sweep 认领并以 ♻️ 标记重投（诚实 at-least-once）
- **鉴权集成**（可选）：发送前经 `gateway-authz` 按 `qqbot` 平台策略判定；拒绝=确定性 failed，不静默丢
- 平台拒绝（如腾讯主动消息窗口期过期）会以干净的 `ok:false + error` 返回给模型

## 安装

```bash
dsh plugin --profile web add dsh-qq-sender
```

`cordis.patch.yml`：

```yaml
- insert:
    - id: qq-sender
      name: dsh-qq-sender
      config:
        appId: '你的AppID'            # 或环境变量 QQBOT_APPID
        appSecret: '你的AppSecret'    # 或 QQBOT_SECRET
        defaultTarget: A7D1BA...      # owner 别名与无参调用的目标 openid
```

配套给 `dsh-gateway-essentials` 配好鉴权白名单（否则 authz 默认拒绝一切发送）：

```yaml
- insert:
    - id: gateway-essentials
      name: dsh-gateway-essentials
      config:
        authz:
          platforms:
            qqbot:
              allowedUsers: [A7D1BA...]   # 允许推送的 openid
```

## 使用

**模型工具** `qq_send_message`：

```
用 qq_send_message 给 owner 发一条消息，内容是"收盘简报已生成"
```

参数：`target`（openid 或 `owner`/`me` 别名）、`text`（QQ Markdown 支持）。

**程序化服务** `ctx.get('qq-sender')`（供 dsh-automation 等其他插件调用）：

```js
const sender = ctx.get('qq-sender')
await sender.send('owner', '## 收盘简报\n…')
```

## 平台限制（腾讯官方机器人）

- 主动私聊消息仅能发给**近期主动联系过机器人的用户**（平台窗口期，过期拒绝）
- 群聊基本不允许无 @ 主动推送（本插件只做 C2C）
- 被拒时 agent 会收到明确的错误说明，台账记为 failed

## 测试

```bash
node --test     # 8 条单测（mock 发送端，覆盖台账/鉴权/重投/故障降级）
```
