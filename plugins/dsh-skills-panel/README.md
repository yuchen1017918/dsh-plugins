# dsh-skills-panel

DeepSeek Harness 侧边栏「Skills 与 MCP」工作台：在新对话按钮与历史列表之间注入一个入口（与记忆系统/定时任务/成本与用量同排），点击打开全屏面板，统一管理已挂载的 Skills 与 MCP 服务器——每行一个开关，禁用后立即从模型可用目录移除，随时恢复。

A Skills & MCP workbench for DeepSeek Harness: a sidebar entry between New Session and the workspace history opens a fullscreen panel listing every mounted skill and MCP server with enable/disable toggles.

## 机制 / How it works

- **Skills**：禁用 = 注册一个 rank-0 影子 provider，用同名候选（`invocation = {modelInvocable:false, userInvocable:false}`）压过所有 filesystem/bundled provider（rank 100–600）。官方消费端（tool-skill catalog / `skill` 工具 / `/name` 手势 / apiproxy 列表）都按 invocation 过滤，因此立即生效且不碰任何 SKILL.md 文件。名单持久化在 `$DSH_HOME/skills-panel/disabled-skills.json`。
- **MCP**：禁用 = 在 profile `cordis.patch.yml` 追加 id 定向的 `disabled: true` 覆盖行，由官方补丁监视器热卸载对应条目（连接断开、工具注销）；启用 = 删除该行。写入前用 YAML 解析校验、临时文件 + rename 原子落盘，全程保留文件注释。

- **Skills**: disabling registers a rank-0 shadow provider whose same-name candidate (with `invocation = {modelInvocable:false, userInvocable:false}`) outranks every filesystem/bundled provider (rank 100–600). Official consumers filter by invocation, so the toggle takes effect immediately without touching any SKILL.md. The name list persists at `$DSH_HOME/skills-panel/disabled-skills.json`.
- **MCP**: disabling appends an id-targeted `disabled: true` override row to the profile's `cordis.patch.yml`, which the official patch watcher hot-disposes (disconnect + tool unregister); enabling removes the row. Writes are YAML-validated and atomically renamed, keeping all file comments intact.

## 安装 / Install

```bash
cd /path/to/deepseek-harness
pnpm dsh plugin --profile web add file:/path/to/dsh-skills-panel
# 重启宿主后生效（bundle 在 boot 时挂载）
```

## 构建 / Build

```bash
node scripts/build.mjs
```

产物：`lib/index.js`（host）、`lib/typert.host.js`（host-face Typert 清单，经 `./typert` export 由 typert-loader 注册）、`lib/client.js`（Web client，经 `dsh.client` 挂载）。

## 边界 / Limits

- preset scope 层同名 skill 会遮蔽 global 层，无法被本面板禁用（本机默认无 preset，不受影响）。
- 缺少 loader 条目 id 的 MCP 实例不可管理（面板会标注）。
- MCP 开关依赖官方 patch watcher，变更在 1–2 秒内热生效，无需重启宿主。
