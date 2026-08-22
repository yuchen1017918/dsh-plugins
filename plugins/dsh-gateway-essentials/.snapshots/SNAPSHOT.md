# SNAPSHOT — dsh-gateway-essentials（2026-08-17）

## 状态：✅ 已交付并上线用户 web profile

## 交付物（/home/yuchen_wang/workspace/dsh-gateway-essentials/）
- `index.js` — Cordis 入口：provide `gateway-ledger`/`gateway-authz` 服务 + 工具 `gateway_ledger_status` + 启动 sweep + `gateway-ledger/recovered` 事件
- `src/ledger.js` — 送达台账（Hermes delivery_ledger.py 移植，node:sqlite，零依赖）
- `src/authz.js` — 鉴权引擎（Hermes _is_user_authorized 决策链移植，fail-closed）
- `tests/*.test.mjs` — 28 条单测全绿（node --test）
- README.md — 用法 + 10 行集成示例

## 验证证据
- 单测 28/28（含崩溃恢复/双抢防重/超次 abandoned/fail-closed 12 条决策表）
- gwtest 独立 profile（DSH_HOME=.scratch/dshhome, 端口 3099）干净安装启动 → 端口 200
- 崩溃恢复端到端：伪造死 owner 行 → patch 配置变更热重载 → sweep 认领（attempts 0→1）
- 安全审计：六维全过（零依赖/无网络/全参数化 SQL/fail-closed/DB 0600/无密钥）
- 生产：`pnpm add file:...` + cordis.patch.yml 插行（.bak 备份）→ 热加载成功、3080 实例存活、ledger.db 0600 落盘

## 生产配置（~/.dsh/profiles/web/cordis.patch.yml 末尾）
`- insert: [{id: gateway-essentials, name: dsh-gateway-essentials}]`（全默认：fail-closed、sweep 认领全平台）

## 本次踩坑（DSH 插件开发可复用教训）
1. node:sqlite 的 `db.exec(sql)` **立即执行且不绑参数**（占位符变 NULL）；带参必须 `db.prepare(sql).run(...)`
2. 注册服务用 `ctx.provide(name, value)`；`ctx.set` 是"覆写已提供服务"，会抛 without provide
3. 工具定义必须有 `output: {schema, render}`；execute 返回 schema 值，render 转 content
4. JSON Schema 方言受限：required 只能在对象层（字符串数组）、additionalProperties 必须布尔、type 不能是数组
5. `dsh web` 硬绑 profile 名 "web"；自定义 profile 用 `--profile <name>` 放命令**前面**（web 不认父级 --profile）
6. `dsh plugin add` 会把 cordis.patch.yml 重写成模板 `[]`（改完补丁要再核对）
7. profile 的 file: 依赖是**拷贝**不是软链——改代码后要 rm -rf + pnpm add 重装
8. pnpm 默认 store 在 workspace 外会被沙箱挡——用 `--store-dir` 指进 workspace
9. DSH_HOME 环境变量可覆盖（优先于 ~/.dsh），沙箱内测 profile 全靠它

## 下一步（未做，按需）
- 集成到 dsh-qqbot/dsh-wechat-bridge：出站前 recordObligation → ACK 后 markDelivered，订阅 recovered 事件重投
- 发 npm / GitHub（用户定）
- 给 ledger 加 last_error 查询工具（排查失败原因）
