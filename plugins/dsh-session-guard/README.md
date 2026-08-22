# dsh-session-guard

DSH 插件：坏会话日志隔离 + 医生工具。一个损坏的会话文件不再拖垮整个会话列表。

社区 bug #1043/#1047/#1473/#1550/#2590/#2002：jsonl 后端 `list()` 会解析每一个 artifact，第一个解不开的文件让 session.list 整体 500 → Web 侧边栏全部会话消失、宿主启动崩溃循环。本插件在不替换任何服务的前提下给共享的 `sessionPersistence` 单例加防护。

## 行为

| 路径 | 动作 |
|---|---|
| 启动 sweep（可关） | 扫描 `~/.dsh/sessions`，首帧解不开/首行非法的 artifact **重命名**隔离到 `~/.dsh/session-quarantine/`（绝不删除），落 JSONL 台账 |
| `list` / `listSnapshots` 抛错 | 跑一次 sweep → 有隔离则重试一次 → 仍失败才上抛 |
| `load` / `inspect` 抛 corruption | 从错误信息提取 artifact 路径 → 隔离 → 原样上抛 |
| 医生工具 `session_guard` | status / list / sweep / restore / purge（restore/purge 需显式文件名） |

## 原理（源码验证过）

- web profile 唯一持久化 = `@deepseek-ai/dsh-session-persistence-jsonl`（base bundle patch 行），root = `!!js dshHomePath('sessions')`。
- 布局 `sessions/<project>/<session>/session.jsonl[.zstd]`；本机实测全部 zstd（魔数 `28b52ffd`）。
- 首帧探测 = 帧边界结构扫描（同后端 `scanZstdFrames` 算法）+ 只解压第一帧（Node 内置 `node:zlib` zstd）→ 零运行时依赖。
- 包装点在**共享单例实例上**（`ctx.inject(['sessionPersistence'])` + 方法原地包一层 + Symbol 标记幂等），所有消费路径（侧边栏、投影缓存、冷加载）自动受益。

## 安装

profile `package.json`：

```json
"dependencies": { "dsh-session-guard": "link:/home/yuchen_wang/workspace/dsh-session-guard" }
```

`cordis.patch.yml`：

```yaml
- insert:
    - id: session-guard
      name: dsh-session-guard
      config:
        # sessionsRoot: /home/yuchen_wang/.dsh/sessions      # 可选，默认 ~/.dsh/sessions
        # quarantineDir: /home/yuchen_wang/.dsh/session-quarantine
        # sweepOnBoot: true                                  # 默认 true
        # maxFrameProbeBytes: 262144                         # 首帧探测上限
```

## 测试与演练

```sh
node --test                     # 24 个用例
node scripts/dry-run.mjs        # 对真实 sessions 根只读演练（绝不改名）
```

## 已知边界

- 只治"单文件坏"。seq 损坏的**根因**在写入路径（本插件事后隔离，修不了根；doctor 可恢复/清除隔离件）。
- 首帧超过 `maxFrameProbeBytes` 的病态文件会被保守隔离（header 行仅 ~200B，实际不可能出现）。
- `restore` 会把坏文件放回原处（显式操作才执行，放回后可能再次拖垮 list）；`purge` 是显式永久删除。
- 上传 npm 时 `files` 不含依赖；本插件零运行时依赖，`node:zlib` zstd 需要 Node ≥ 24（本项目 engines 同 harness）。
