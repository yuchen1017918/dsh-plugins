# dsh-plugins

> DeepSeek Harness 自研插件合集 · A collection of self-developed plugins for DeepSeek Harness (DSH)

覆盖四大方向：**界面增强（UI/UX）× 可靠性守护 × 安全审计 × 生态集成**——17 个即装即用的插件 + 1 个一体化启动脚本，全部本地实测通过（DSH 0.1.1-rc.2 / web profile / 端口 3080）。

## 亮点

- 🎨 **界面增强**：毛玻璃主题同步（aqua-sync）、右键菜单 & 浮动工具栏、新对话问候语、语音输入、轨迹手风琴、Skills/MCP 工作台、费用工作台
- 🛡️ **可靠性**：审批超时 fail-closed（修复社区 #1471/#2105 挂死问题）、会话日志隔离检疫（#1043/#1473/#1550/#2590）、投递账本
- 🔐 **安全**：插件自动审计门（新装插件用宿主模型审计）+ WebUI 认证
- 💬 **集成**：QQ 主动推送、Hermes 消息桥、VS Code 侧边栏面板、LAN 局域网访问 overlay
- ⏰ **自动化**：定时任务调度、预约重启（忙会话避让）

## 快速开始

```bash
git clone git@github.com:yuchen1017918/dsh-plugins.git
cd dsh-plugins
pnpm install

# 安装单个插件到你的 DSH profile（file: 拷贝安装 / link: 符号链接热更）
dsh plugin --profile web add file:$PWD/plugins/dsh-voice
# 或
dsh plugin --profile web add link:$PWD/plugins/dsh-context-menu
```

每个插件目录都是独立包（含 `package.json` + `dsh.bundle` 声明），也可直接 `dsh plugin --profile web add <绝对路径>`。

## 插件目录

| 插件 | 说明 |
|---|---|
| [dsh-approval-timeout](plugins/dsh-approval-timeout) | 审批链超时 watchdog，fail-closed 防止审批永不弹出导致挂死 |
| [dsh-aqua-sync](plugins/dsh-aqua-sync) | aqua 主题壁纸/设置跨源同步 + 本地 UI polish |
| [dsh-automation](plugins/dsh-automation) | 定时调度任务到新鲜 Agent 会话，Web 管理 |
| [dsh-code-security](plugins/dsh-code-security) | 新装插件自动审计门 + 批量审计工具（`gate/` 为插件本体） |
| [dsh-context-menu](plugins/dsh-context-menu) | 右键菜单：复制/引用/分支/会话操作 |
| [dsh-cost-panel](plugins/dsh-cost-panel) | 费用 & token 工作台（背靠社区 dsh-cost-meter） |
| [dsh-gateway-essentials](plugins/dsh-gateway-essentials) | 投递账本（至少一次投递）+ authz allowlist |
| [dsh-greeting](plugins/dsh-greeting) | 新对话页按时段问候语 + 推荐提示词芯片 |
| [dsh-hermes-bridge3](plugins/dsh-hermes-bridge3) | 暴露 Hermes 会话工具为 `mcp__hermes__*`（180s 冷启动超时） |
| [dsh-lan](plugins/dsh-lan) | LAN 访问 overlay：0.0.0.0 绑定 + secure-context polyfill |
| [dsh-qq-sender](plugins/dsh-qq-sender) | QQ 主动推送（REST-only，投递账本） |
| [dsh-restart-scheduler](plugins/dsh-restart-scheduler) | 预约重启 DSH，忙会话自动避让 |
| [dsh-session-guard](plugins/dsh-session-guard) | 损坏会话日志隔离检疫，防止一个坏文件拖垮会话列表 |
| [dsh-skills-panel](plugins/dsh-skills-panel) | Skills & MCP 工作台：启停开关集中管理 |
| [dsh-trajectory-accordion](plugins/dsh-trajectory-accordion) | 工具调用/思考块手风琴，轨迹视图保持清爽 |
| [dsh-voice](plugins/dsh-voice) | 语音输入：Web Speech 实时转写，降级为录音文件 |
| [dsh-vscode-panel](plugins/dsh-vscode-panel) | VS Code 侧边栏集成 DSH Web UI |

## 启动脚本

[`start_dsh.sh`](start_dsh.sh) —— 一体化启动脚本（参考 start_hermes.sh 风格）：

```bash
~/start_dsh.sh [start|stop|status|logs]
```

按本机 WSL 环境编写（tmux 托管、端口 3080、单实例锁、启动后防"假成功"复核、LAN IP 自动探测）。**路径常量在文件头部可改**，换机器部署时只需调整 `REPO_DIR`、`PNPM`、`LOG_FILE` 三个变量。

## 第三方依赖 / Credits

以下项目为**上游第三方**，本仓库不打包、不下发，仅作引用与致谢：

- [dsh-cost-meter](https://github.com/Han-1413141/dsh-cost-meter) — DeepSeek Harness 会话费用统计（MIT, © dsh-cost-meter contributors）。`dsh-cost-panel` 的后端服务，请从上仓库安装最新版。
- [dsh-whale-pet](https://github.com/rongzi5/dsh-whale-pet) — `@deepseek-ai/dsh-client-ui-whale-pet` 官方包镜像（MIT, © DeepSeek）：帧级 3D 鲸鱼桌宠。请从 npm 直接安装：`dsh plugin --profile web add @deepseek-ai/dsh-client-ui-whale-pet`。

## 许可

[MIT](LICENSE) © 2026 yuchen1017918
