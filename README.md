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

## 上游与致谢 / Upstream & Credits

本仓库是**魔改 + 自研**混合集合：部分插件 fork 自社区开源项目（改动后打包、版本号独立演进），
其余为原创。按证据等级致谢如下。

### 魔改自上游（fork & heavily modified）

| 本仓库插件 | 上游仓库 / 包 | 上游许可 |
|---|---|---|
| `dsh-automation` | [titanwings/dsh-automation](https://github.com/titanwings/dsh-automation) | MIT |
| `dsh-code-security` | [ihuajiu/dsh-code-security](https://github.com/ihuajiu/dsh-code-security)（再上游 [OpenAI codex-security](https://github.com/openai/codex-security)） | Apache-2.0 |
| `dsh-vscode-panel` | [Fengze233/dsh-vscode](https://github.com/Fengze233/dsh-vscode) | MIT |
| `dsh-lan` | [moxisuki/dsh-lan](https://github.com/moxisuki/dsh-lan) | MIT |
| `dsh-voice` | [anweat/dsh-voice-webspeech](https://github.com/anweat/dsh-voice-webspeech)（npm `dsh-voice-webspeech`） | MIT |
| `dsh-cost-panel` | npm [`dsh-cost-panel`](https://www.npmjs.com/package/dsh-cost-panel)（v1.6.1，作者 sjtuszh） | — |
| `dsh-skills-panel` | npm [`@linxin666/dsh-client-ui-skill-explorer`](https://www.npmjs.com/package/@linxin666/dsh-client-ui-skill-explorer)（源码 [zhu1090093659/dsh-web-ui](https://github.com/zhu1090093659/dsh-web-ui)） | — |
| `dsh-context-menu` | npm [`@nacocx/dsh-ui-context-menu`](https://www.npmjs.com/package/@nacocx/dsh-ui-context-menu) | — |

以上插件的 LICENSE 均已在各自目录内保留（如 `dsh-vscode-panel/LICENSE` © Fengze233、`dsh-code-security/LICENSE` Apache-2.0），符合上游许可条款。

### 派生 / 集成对象

| 本仓库插件 | 上游 | 说明 |
|---|---|---|
| `dsh-gateway-essentials` | [NousResearch/HermesAgent](https://github.com/NousResearch/HermesAgent)（MIT） | 从 Hermes 消息网关提炼台账与鉴权两件套 |
| `dsh-hermes-bridge3` | [NousResearch/HermesAgent](https://github.com/NousResearch/HermesAgent)（MIT） | 桥接 Hermes 自身的 `mcp serve` |

### 相关社区项目（同族参考，未打包）

- [dsh-cost-meter](https://github.com/Han-1413141/dsh-cost-meter) — MIT，© dsh-cost-meter contributors。`dsh-cost-panel` 的后端服务，请从上仓库安装最新版。
- [dsh-whale-pet](https://github.com/rongzi5/dsh-whale-pet) — `@deepseek-ai/dsh-client-ui-whale-pet` 官方包镜像（MIT, © DeepSeek）。请从 npm 直接安装：`dsh plugin --profile web add @deepseek-ai/dsh-client-ui-whale-pet`。
- [dsh-client-ui-aqua](https://www.npmjs.com/package/dsh-client-ui-aqua) — aqua 毛玻璃主题本体，`dsh-aqua-sync` 是它的跨 origin 同步扩展，主题请从 npm 安装。

### 原创（in-house）

`dsh-approval-timeout`、`dsh-aqua-sync`、`dsh-greeting`、`dsh-qq-sender`、`dsh-restart-scheduler`、
`dsh-session-guard`、`dsh-trajectory-accordion`（另含同类社区项目参考：
[`dsh-plugin-greeter`](https://www.npmjs.com/package/dsh-plugin-greeter)、[`dsh-smart-restart`](https://www.npmjs.com/package/dsh-smart-restart)）。

> 若发现某插件来源标注有误或遗漏（本仓库插件多为社区采集 + 魔改演进，历史来源可能不完整），
> 欢迎提 Issue 或 PR 指正，我们会及时修正致谢。

## 许可

[MIT](LICENSE) © 2026 yuchen1017918
