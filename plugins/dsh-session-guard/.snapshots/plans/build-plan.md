# dsh-session-guard 插件构建计划（2026-08-17）

## 目标
修复 corrupt-log 拖库族 #1043/#1047/#1473/#1550/#2590/#2430/#2002：单个坏会话日志让 session.list/listSnapshots 整体 500 → Web 侧边栏全部会话消失/启动崩溃。
方案：不替换服务，`ctx.inject(['sessionPersistence'])` 拿到单例后在实例上包一层方法（所有消费者共享同一实例，包装对所有调用路径生效）。

## 已验证机制（源码证据）
1. jsonl 后端是 web profile 唯一持久化（base bundle cordis.patch.yml:98，root=!!js dshHomePath('sessions')）。
2. 布局：`sessions/<projectKey>/<sessionDir>/session.jsonl[.zstd]`，本机实测全部 .zstd（魔数 28b52ffd）。
3. list() 会因三类问题整体抛：①`readFirstZstdLine` 首帧解码失败（#2002 崩溃循环）②`assertStoredIdentity` 前缀校验失败 ③重复 id/编码错配。首行 JSON 非法反而被静默跳过。
4. `SessionPersistenceCorruptionError` 无 path 字段，但 jsonl 后端 message 内含引号路径（index.ts:277）。
5. Node 24 内置 `node:zlib` 提供 zstdDecompressSync（实测可用）→ 插件零运行时依赖。
6. `ctx.inject(['sessionPersistence'], cb)` 是官方服务消费姿势（ApprovalService 同款）；HMR 重挂载需防重复包装（实例标记）。

## 设计
- **boot sweep**（apply 时异步跑）：扫描 root 下每个 session.jsonl/.zstd，探测首帧首行（渐进 chunk 尝试 zstdDecompressSync，≤256KB 封顶）；解码失败或首行非法 → 重命名隔离到 `~/.dsh/session-quarantine/`（绝不删除），落 JSONL 台账。
- **方法包装**（单例上原地包，WeakSet/标记幂等）：
  - `list`/`listSnapshots`：抛错 → 跑一次 sweep → 有隔离则重试一次 → 仍失败才 rethrow。
  - `load`/`inspect`：抛 corruption → 从 message 提取路径（正则 + 兜底按 id 扫目录）→ 隔离该文件 → 原样 rethrow。
- **doctor 工具** `session_guard`：status / list / restore / purge / sweep（restore/purge 显式参数才执行）。
- 零运行时依赖；Config：`sessionsRoot`（默认 ~/.dsh/sessions）、`quarantineDir`、`sweepOnBoot`、`maxFrameProbeBytes`（默认 262144）。

## 步骤
1. [x] 验证 seam 与数据布局
2. [x] 建仓库 + probe/quarantine/wrapper 三模块 + 单测 24/24 全绿
3. [x] 只读演练：真实 ~/.dsh/sessions 56 个 artifact 全量探测 0 误报
4. [x] pnpm link + cordis.patch.yml 插行（激活需宿主重启，与 approval-timeout 同步生效）
5. [x] README + 计划 + 记忆

## 实测坑（沉淀）
- node --test 不认目录参数（Node 24），用默认发现。
- zstd 帧无长度字段：渐进 chunk 探测在截断/多帧边界有假阴假阳，必须移植帧边界扫描（scanZstdFrames 算法）。
- 隔离文件名时间戳不能放扩展名后（list() 过滤失效）；ledger.jsonl 自身也会被 .jsonl 后缀匹配（需排除）。

## 边界（README 明示）
- 只治"单文件坏"；seq 损坏根因在写入路径（本插件事后隔离，修不了根）。
- 首帧 >256KB 的极端文件会被保守隔离（header 行仅 ~200B，实际不可能）。
- restore 会把坏文件放回原处（用户显式要求才做）；purge 是显式删除。
