# dsh-greeting

DSH 新对话页问候语 + 推荐提示词。纯客户端插件（DOM 注入，不改宿主源码），装在 web profile 后，新对话页（hero 空态）会出现：

- **问候语**：按时段自动变化（早上好 / 上午好 / 中午好 / 下午好 / 晚上好 / 夜深了），带一行副标题。
- **推荐提示词**：6 个中文提示词芯片，点击即把内容写入输入框草稿（可直接编辑或发送，不会自动发送）。

## 安装

```sh
dsh plugin --profile web add file:/path/to/dsh-greeting
# 新插件行需要重启宿主生效
```

## 行为细节

- 只在 `[data-phase='hero']`（无会话或空白会话）时渲染；进入普通对话自动消失，切回新对话恢复。
- 芯片点击优先走权威草稿路径 `conversation.input.shell(id).setDraft()`；冷启动无会话时先 `workspaces.startSession()` 开空白会话再落草稿；无工作区时兜底直接写入 textarea。
- 全部样式走 DSH `--dsw-*` 设计令牌（带兜底色值），深浅色主题自适应。

## 开发

```sh
node scripts/build.mjs   # 产出 lib/index.js + lib/client.js（client 含 sourcemap）
```

client bundle 改完复制到 profile 的 node_modules 后由 client-HMR 热生效；新增插件行需重启宿主。

## 已知边界

- 提示词为代码内常量，暂不支持用户自定义配置。
- 问候语/提示词文案为中文（与 DSH 产品文案一致），无多语言。
