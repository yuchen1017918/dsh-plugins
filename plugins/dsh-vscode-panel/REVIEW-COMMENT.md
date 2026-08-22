## 源码审查反馈（WSL 用户实测）

先声明：我是抱着"先审后装"的态度 clone 了源码逐文件看的，结论是**代码质量在社区插件里属于第一梯队**——零运行时依赖、纯模块依赖注入可单测、设计文档齐全。具体几点观察：

### 👍 做得好的

1. **host 回环白名单是硬强制**：`normalizeConfig` 里非回环地址直接回退默认并记错误，不只是嘴上说说
2. **CSP 最小权限**：`default-src 'none'` + frame-src 精确白名单 + script nonce，姿势标准
3. **桥接握手三重校验**：token + origin + source，未握手不激活任何 DOM 拦截
4. **外链协议白名单双重校验**：桥接侧（core.js）+ 扩展侧（host.ts）各一道，纵深防御意识好
5. **进程管理边界清晰**：只杀自己启动的服务、探测到 foreign 端口绝不杀他人进程、父进程退出钩子防僵尸
6. **bridge 安装器稳健**：幂等 + 失败回滚 + begin/end 标记精确卸载 + 空数组字节级还原，只写 ~/.dsh

### 💡 一个 WSL 场景适配点（不算 bug）

插件默认 `autoStart: true` 时在 Windows PATH 找 `dsh.cmd`——WSL 用户的 dsh 在 Linux 侧，Windows PATH 里没有。解法很简单：`dsh.autoStart: false`，插件会探测到已在跑的服务直接复用（WSL2 mirrored 网络下 Windows 可直连 WSL 的 127.0.0.1:3080）。如果 README 加一句"WSL 用户建议 autoStart=false 复用已有服务"，能省掉后来者不少试错。

### ⚠️ 两个低危备注（不影响使用）

1. `dsh.extraArgs` 从 settings 原样传给 `dsh web` 命令——自身配置被投毒时可注入任意参数，属于低危
2. bridge 的 openFile 可请求打开任意绝对路径的文本文件（仅"打开"动作，无内容外发，有 DSH 会话自身权限兜底）

整体：可以放心装。感谢作者的用心——如果社区插件都有这个工程质量，生态会好很多。
