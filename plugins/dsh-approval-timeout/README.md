# dsh-approval-timeout

DSH 插件：给审批 answerer 链加超时看门狗，fail-closed。

社区 bug #1471/#2105/#790/#646：审批弹窗不出现 / answerer 无超时时，工具调用**无限挂起**。上游 `user-approval` 只在"完全没有 answerer"时才 fail-closed，存在一个沉默的 answerer 就会挂死。本插件以 `prepend` 方式包在整条 answerer 链（web / ACP）外层做超时竞速。

## 行为

| 下游链行为 | 结果 |
|---|---|
| 按时回答（人类正常审批） | 原样透传，零影响 |
| 超时未答（弹窗丢失/卡死） | `unavailable`（fail-closed，诚实词汇，不是"用户拒绝"）+ JSONL 台账 + 日志警告 |
| 请求被取消 | `cancelled` |
| 下游抛异常 | `unavailable`（与上游 containment 语义一致） |

超时记录落 JSONL：`ts / outcome / reason / toolName / callId / reasonText / sessionId / timeoutMs`——既是审计，也是将来 UI 重挂丢失提问（#790/#646）的数据源。

## 安装

profile 的 `package.json`：

```json
"dependencies": {
  "dsh-approval-timeout": "link:/home/yuchen_wang/workspace/dsh-approval-timeout"
}
```

`cordis.patch.yml`：

```yaml
- insert:
    - id: approval-timeout
      name: dsh-approval-timeout
      config:
        timeoutMs: 300000        # 可选，默认 300000（5 分钟）
        # ledgerPath: /path/to/ledger.jsonl   # 可选，默认 ~/.dsh/approval-timeout/ledger.jsonl
```

## 设计要点（源码验证过）

- `approval/request` 是 waterfall：`(req, next) => Promise<ApprovalOutcome>`，终点默认 `unavailable`。
- cordis 支持 `ctx.on(name, fn, { prepend: true })`（unshift 到共享 hook 列表头部），挂载顺序无关紧要。
- `scopeTarget` 过滤器对**未打 scope 标签的 root 监听器一律放行**（`packages/core/scope/src/index.ts`），因此一个全局 prepend 监听器对每个 agent 生效，且排在 `api-proxy.ts:1422` 的 web answerer 之前。
- 台账写入 best-effort：磁盘满/权限错只降级为警告，绝不影响 fail-closed 决策。

## 测试

```sh
node --test   # 13 个用例：透传/超时/取消/异常/迟到丢弃/台账
```

零运行时依赖，Node >= 22.19。

## 已知边界

- 超时只治"挂了不答"，治不了"答得太慢但还没到超时"（阈值可在 config 调）。
- 丢失的提问重挂（#790/#646）不在本插件范围：台账已留数据源，UI 侧需配合。
