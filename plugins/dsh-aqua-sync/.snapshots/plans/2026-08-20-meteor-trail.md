# dsh-aqua-sync 流星尾缀（meteor trail）交付快照 — 2026-08-20

## 需求
在自定义 DSH 样式插件（dsh-client-ui-aqua 玻璃磨砂主题）体系中增加：鼠标在聊天页产生流星尾缀；
输入框、侧边栏等已有光晕磨砂质感的玻璃区域**不要**有流星。

## 落地位置
- 实现在 **dsh-aqua-sync**（本地客户端扩展层，web profile 已挂载，file: 依赖）的
  `lib/client.js` —— 不碰 npm 包 dsh-client-ui-aqua，其升级不影响流星模块。
- 新模块 `startMeteor()`：canvas（`data-dsh-aqua-meteor`，fixed inset:0，z-index:6，
  pointer-events:none）+ mousemove 撒粒子 + rAF 渲染（预渲染 sprite + additive/source-over
  随暗亮主题切换 + 速度反向短尾线段）。

## 关键机制
- 启用条件（250ms 时间节流复查，勿用帧计数——headless 低帧率下 %N 帧会漏检）：
  aqua 主题开（html[data-dsh-aqua]）∧ 聊天页（[data-phase=hero] 或 active）∧
  localStorage `dsh.ui-aqua.meteor !== "0"` ∧ 无 prefers-reduced-motion。
  不满足 → canvas display:none + 清粒子。settling 阶段不启用。
- 排除区域（EXCLUDE 选择器）：sidebarCol / data-dsh-inputbar / data-composer-card /
  data-dsh-stats / data-dsh-trajectory / data-dsh-details / data-dsh-surface /
  data-dsh-add / role=menu|dialog|alert|tooltip / header。
  双层防线：mousemove target.closest() 不生成；粒子坐标命中 excludeRects（300ms TTL
  缓存 + getBoundingClientRect 膨胀 6px）→ fade 快淡（alpha×0.8/帧）。消息气泡**不**排除。
- 防重入：`window.__dshAquaMeteor` 全局守卫，client-hmr 原位换 fiber 时先 dispose 旧实例；
  apply() 返回组合 disposer（sync interval + meteor）。
- 开关 `dsh.ui-aqua.meteor` 已加入 KEYS → 自动纳入 /aqua-sync 跨 origin 同步。

## 验证（.scratch/，15 项断言全绿）
- meteor-harness.html：模拟 DSH 聊天页 DOM（sidebarCol/header/inputbar/composer-card/
  stats/bubble，data-phase=active，暗色主题），stub __ModuleLoader__ 加载真实 client.js。
- meteor-verify.mjs（playwright，npx 缓存 e41f203b7505f1fb）：聊天区移动粒子>0 px（平均
  RGB≈[157,188,236] 蓝白）；侧边栏/输入框/header 内移动 → canvas 全透明；离聊天页隐藏、
  返回恢复；meteor="0" 与 aqua 关闭均隐藏；无 pageerror。
- 截图 meteor-dark.png / meteor-light.png 供视觉复核。

## 部署
- cp lib/client.js → ~/.dsh/profiles/web/node_modules/dsh-aqua-sync/lib/client.js
  （file: 依赖是拷贝件，md5 已核一致）。写 ~/.dsh 需 danger-full-access。
- 热生效走 client-hmr（host 500ms stat 轮询 mtime/size → SSE /plugins/events 原位换 fiber），
  免重启免刷新（页面开着即生效）；稳妥起见浏览器刷新一次即可。
- 卸载/回滚：git checkout 本文件后重新 cp。

## 待办
- [ ] 用户浏览器终验：聊天页滑鼠标见流星；滑到输入框/侧边栏流星消失；设置页无流星。
