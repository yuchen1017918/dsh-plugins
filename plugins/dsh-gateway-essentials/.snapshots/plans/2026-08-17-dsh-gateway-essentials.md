# 计划：dsh-gateway-essentials — Hermes 网关精华件移植

日期：2026-08-17
目标：把 Hermes 网关两个精华件提炼为 DSH 插件（npm 包），在用户 web profile 实测通过。
源：~/Hermes-Agent/gateway/{delivery_ledger.py, authz_mixin.py}（MIT 许可，Nous Research）

## 范围边界（最小改动）

- ✅ 移植：送达台账 delivery ledger（状态机 + 崩溃恢复 + 诚实 at-least-once）
- ✅ 移植：鉴权 allowlist（平台/用户/群聊决策链，默认拒绝）
- ❌ 不搬：pairing 配对流程、relay 委托、adapter 自我策略（Hermes 特有，无对应消费者）
- ❌ 不搬：平台连接器（QQ/微信等已有 dsh-qqbot / dsh-wechat-bridge）
- ✅ 交付形态：单个 npm 包 `dsh-gateway-essentials`，零运行时依赖（node:sqlite 内置）

## 设计决策

1. 存储：node:sqlite（DSH 官方 storage-sqlite 同款后端，Node≥22.19 内置），
   独立库文件 `$DSH_HOME/gateway-essentials/ledger.db`，WAL 模式。
   不依赖 @deepseek-ai/dsh-storage 内部服务契约（仓库外插件稳定性优先）。
2. 台账表结构与 Hermes 逐列对齐：obligation_id/session_key/platform/chat_id/
   thread_id/content/state/attempts/created_at/updated_at/owner_pid/
   owner_started_at/last_error。
3. 状态机：pending → attempting → delivered|failed；超次/过期 → abandoned；
   attempting/failed 重投时带 ♻️ 标记（诚实 at-least-once，不静默重复）。
4. 进程存活性：pid + 进程启动时间戳（Linux /proc/<pid>/stat；Windows 退化为
   process.kill(pid,0)，Node 版无 Python os.kill 的 Ctrl+C 坑）。
5. 鉴权决策链（裁剪自 authz_mixin._is_user_authorized，无 Hermes 依赖的部分）：
   平台 allow-all → 群聊 chat 白名单 → 机器人策略 → 无 user_id 拒绝 →
   全局 allow-all → 平台用户白名单/群用户白名单/全局白名单（并集，支持 *）→ 默认拒绝。
6. 插件形态：function plugin（named exports: name/inject/apply），无 default export；
   服务经 ctx.set('gateway-ledger') / ctx.set('gateway-authz') 暴露给其他插件复用；
   模型可见工具仅 gateway_ledger_status（可查台账）。
7. 配置全部走 cordis.patch.yml 可调（无硬编码旋钮）：dbPath、maxAttempts=3、
   staleAfterSeconds=86400、retentionSeconds=604800、maxRows=500、
   allowAll/globalAllowedUsers/perPlatform{users,groups,chats,allowAll}/allowBots。

## 目录结构

```
dsh-gateway-essentials/
  package.json          # type: module; exports: ./index.js, ./src/ledger.js, ./src/authz.js
  index.js              # cordis 入口：apply(ctx, config)，注册服务 + 工具 + 启动清扫
  src/ledger.js         # DeliveryLedger 类（纯 Node，可脱离 DSH 单测）
  src/authz.js          # authorize(source) 决策引擎（纯函数，可单测）
  tests/*.test.mjs      # node:test 单测（无需 DSH 运行时）
  README.md             # 用法 + 集成示例（供 dsh-qqbot 等插件调用）
```

## 测试策略

1. 单测（node --test）：台账状态机/崩溃恢复（伪造死 owner）/幂等 obligation_id/
   超次 abandoned/保留修剪；鉴权 12 条决策表。
2. 启动测试：`dsh plugin --profile gwtest add .`（本地路径），
   `dsh --profile gwtest web --port 3099` 启动验证（不碰用户 3080 实例），
   通过 gateway_ledger_status 工具或日志确认服务注册。
3. 安全扫描（提交前 security-audit 纪律）：重点审台账文件权限（600）、
   SQL 注入面（全部参数化）、鉴权 fail-closed 证明。

## 验收标准

- [ ] 单测全绿；台账在模拟崩溃后能恢复重投并带标记
- [ ] gwtest profile 干净安装启动成功，HMR 可复用
- [ ] 安全扫描通过；ledger.db 权限 600
- [ ] 用户 web profile 实测：记录一条 obligation → 标记 delivered → 状态可查
- [ ] README 给出 dsh-qqbot 集成示例代码（10 行内）
