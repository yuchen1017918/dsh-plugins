# dsh-restart-scheduler

重启调度器：**任意 Web 会话**都可以预约重启 DSH，且**并行会话感知**——到点时如果还有其他会话正在工作（回合未闭合），自动等待其空闲后再重启；连续等待超过 `maxWaitMs`（默认 10 分钟）强制重启，防止卡死的会话永远阻塞。

- 侧边栏「Restart」入口（Skills & MCP 之下）+ 倒计时弹窗：`+30s / +1min / +5min / Restart now / Cancel`。
- 任意会话预约后，所有会话的入口都会显示脉冲圆点（状态全局共享，走 `/dsh-restart/status` 轮询）。
- 忙检测 = 扫描 `ctx.sessions.list()` 活会话事件尾部的 `turn/start`/`turn/end` 配对（含 QQ 机器人、自动化任务等所有同宿主会话）。
- 重启动作 = detached 子进程 `sleep(graceSeconds)` 后执行 `restartScript`（默认 restart5.sh，以 3080 端口为真相源清场并 relaunch），DSH 进程退出后子进程过继 init，不受连坐。
- 路由 `/dsh-restart/*` 被 dsh-webui-auth 的登录闸门保护（与 /aqua-sync 一致）。

配置（cordis.patch.yml 的 `restart-scheduler` 行）：

| 键 | 默认 | 说明 |
|---|---|---|
| `restartScript` | `/home/yuchen_wang/workspace/dsh-restart5.sh` | 重启脚本绝对路径 |
| `graceSeconds` | `5` | 触发到开杀的宽限期（让响应刷完） |
| `maxWaitMs` | `600000` | 等待忙时会话的上限，超时强制重启 |

安装：

```bash
cd <deepseek-harness 源码目录>
pnpm dsh plugin --profile web add ~/workspace/dsh-restart-scheduler
# 重启 dsh 后生效
```

已知边界：预约状态保存在内存中，DSH 进程被外部杀灭后预约丢失（重启本身是动作，符合预期）；`Restart now` 同样避让忙时会话（如需无视忙状态，稍等 `maxWaitMs` 或使用终端直接跑 restart5.sh）。
