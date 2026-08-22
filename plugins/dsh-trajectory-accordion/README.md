# dsh-trajectory-accordion

工具调用 / 思考手风琴：在会话轨迹中**展开下一个**工具调用或思考块时，**自动收起上一个**已展开的行（同屏同时只保留一个展开的详情，保持长对话视图清爽）。

- 纯 client 插件，零依赖，随 Web 客户端加载，无需重启服务端配置。
- 作用于 `[data-expandable="true"]` 的 disclosure 行（工具调用卡、思考块、上下文注入行）。
- 展开动作由 React 拥有状态，插件只在用户展开新行后程序化收起其余行，不会改写 DSH 的展开状态模型。

安装：

```bash
cd <deepseek-harness 源码目录>
pnpm dsh plugin --profile web add ~/workspace/dsh-trajectory-accordion
# 重启 dsh 后生效
```

卸载：`pnpm dsh plugin --profile web remove @dsh-external/dsh-trajectory-accordion`（并重启）。
