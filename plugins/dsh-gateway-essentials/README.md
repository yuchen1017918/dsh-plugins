# dsh-gateway-essentials

把 Hermes 网关（[HermesAgent](https://github.com/NousResearch/HermesAgent)，MIT）的两个精华件提炼成 DeepSeek Harness 插件：

1. **送达台账 DeliveryLedger** —— 出站回复的持久化义务台账：崩溃不丢消息，诚实 at-least-once（`src/ledger.js`）
2. **鉴权引擎 GatewayAuthz** —— 按平台/用户/群聊白名单的 fail-closed 准入决策（`src/authz.js`）

零运行时依赖（`node:sqlite`，Node ≥ 22.19）。

## 为什么

- DSH 现役 IM 网关插件（dsh-qqbot 等）有已知痛点：消息静默丢失（dsh-qqbot issue #7）、无权限系统（issue #1）。
- Hermes 网关在这两点上有久经实测的实现，但其代码与 Hermes 内核深度耦合（依赖 `agent.conversation_loop`、`hermes_cli.config` 等），无法整体搬迁。
- 本插件只搬两个**纯逻辑件**：台账状态机 + 鉴权决策链，不依赖任何 Hermes 内部模块。

## 安装

```bash
dsh plugin --profile web add dsh-gateway-essentials   # npm 发布后
# 或本地路径
dsh plugin --profile web add /path/to/dsh-gateway-essentials
```

重启 `dsh web`。配置写在 profile 的 `cordis.patch.yml`：

```yaml
- insert:
    - id: gateway-essentials
      name: dsh-gateway-essentials
      config:
        ledger:
          dbPath: ~/.dsh/gateway-essentials/ledger.db   # 默认值，可省
          maxAttempts: 3
          deliverablePlatforms: [qqbot]                  # 本机可发送的平台；省=全部
        authz:
          allowAll: false                                # 全局放行（默认关闭，fail-closed）
          globalAllowedUsers: [10001]
          platforms:
            qqbot:
              allowedUsers: [10001, 10002]               # 私聊白名单
              groupAllowedUsers: [10003]                 # 群聊发信人白名单
              groupAllowedChats: [g-9]                   # 群聊 chat 白名单（可无 user id）
              allowAll: false
              allowBots: none                            # none | mentions | all
```

## 集成到网关插件（10 行内）

其他插件通过服务与事件总线复用本插件：

```js
// 在网关插件的 apply(ctx) 里：
const ledger = ctx.get('gateway-ledger')
const authz = ctx.get('gateway-authz')

// 1) 入站：先鉴权，拒绝的直接回复不入 agent
const { allowed, reason } = authz.authorize({
  platform: 'qqbot', chatType: 'dm', chatId, userId,
})
if (!allowed) return reply(`access denied: ${reason}`)

// 2) 出站：生成回复后先记账，平台 ACK 后销账
const id = ledger.computeObligationId(sessionKey, inboundMsgRef, replyText)
ledger.recordObligation({ obligationId: id, sessionKey, platform, chatId, content: replyText })
ledger.markAttempting(id)
await platformSend(replyText)          // 失败 → ledger.markFailed(id, err)
ledger.markDelivered(id)

// 3) 启动恢复：订阅清扫事件，重投崩溃时未送达的回复
ctx.on('gateway-ledger/recovered', (row) => {
  const text = row.needsMarker ? RECOVERED_MARKER + row.content : row.content
  platformSend(row.chatId, text)
})
```

## 台账语义（与 Hermes 逐列对齐）

| 状态 | 含义 | 恢复行为 |
|------|------|----------|
| `pending` | 发送从未开始 | 原样重投，无重复风险 |
| `attempting` | 发送中崩溃 | 带 ♻️ 标记重投（可能重复，诚实 at-least-once） |
| `failed` | 被明确拒绝 | 重启即重试边界，带标记 |
| `delivered` | 平台已确认 | 保留期后清理 |
| `abandoned` | 超次(3)/过期(24h) | 短暂保留供排查 |

- 行所有权 = pid + 进程启动时间戳，重启后旧进程的行可被认领；认领 UPDATE 带 owner 守卫，不会双抢。
- 所有台账操作 best-effort：**任何台账故障都不会阻塞真实发送**。
- 数据库文件权限 0600，WAL 模式，行数上限 500（可配）。

## 鉴权决策链（fail-closed）

群聊 chat 白名单（可无 user id）→ 机器人策略 → 无 user id 拒绝 → 平台/全局 allow-all → 用户白名单并集（支持 `*` 通配、`@domain` 别名）→ **默认拒绝**。
未配置任何白名单时，所有人被拒（reason `not-in-allowlist`）——不存在静默放行路径。

## 测试

```bash
node --test     # 27 条单测，无需 DSH 运行时
```

## 未移植的部分（有意为之）

Hermes 网关特有的配对流程（pairing）、relay 上游委托、adapter 自我策略、平台角色鉴权——这些依赖 Hermes 的配对存储与适配器框架，属于具体传输插件自己的职责。
