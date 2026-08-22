# dsh-security 审计发现：Windows workdir 包含性绕过 + bundledDir 路径泄露

## 来源

本发现来自在 DeepSeek Harness 上对 `@dsh.so/dsh-security-gate` 的自动化安全审计（preset 自审）。
版本：0.1.3。环境为 Linux/WSL，以下问题在 Windows 主机上可被利用，或在任意平台构成信息泄露。

## 发现 1（高）：Windows 上 session-cwd 歧义 → `resolveWorkdir` 包含性约束可被绕过

**位置**：`plugins/dsh-security/index.js:324-342`（`resolveWorkdir()`）

`resolveWorkdir` 先规范化 `sessionCwd`，再 `resolvePath(sessionRoot, expanded)` 并检查结果位于 `sessionRoot` 内。该检查依赖 Node `path.resolve` 的宿主平台语义；而实际执行命令的 shell 服务（pwsh）对路径的解释与 Node 不同。

- 在 Windows 上，`path.resolve('C:\Users\me\repo', '/etc/passwd')` 不会把 `/etc/passwd` 当 Unix 绝对路径，而是得到 `C:\Users\me\repo\etc\passwd`（仍在 root 内）→ **包含性检查通过**。
- 但 shell 服务拿到的是该解析后的路径；当该目录不存在时可能回退到 session cwd/默认目录，此时未经检查的 `target` 参数即可触达宿主任意目录。
- 核心问题是**两处包含性检查的根不一致**：`resolveWorkdir` 以 `sessionCwd` 为根比较，`resolveTarget` 以 `workdir` 为根比较，模型（被扫描内容提示注入后）可让两者结论相悖（含 UNC 路径、`~`、符号链接等变体）。

**影响**：Windows 主机上可越出工作目录，读取/外传任意主机文件（凭据、SSH 密钥等）。

**建议修复**：
1. 两处使用**同一平台一致的规范化操作**（Windows 上 `path.win32.normalize` + `realpathSync`；拒绝任何与平台规范化形式不一致的 Unix 风格绝对路径或 UNC 路径）。
2. Windows 上显式拒绝以 `/`、`~` 开头或含 `..` 的 `workdir` 值。
3. `resolveWorkdir` 与 `resolveTarget` 使用**同一个包含性根**。

## 发现 2（中）：`dsh_security_resources` 无条件返回绝对 `bundledDir`

**位置**：`plugins/dsh-security/index.js:486-504`（`dsh_security_resources` execute）

工具在未请求详情（`detail !== true`）时也返回 `bundledDir`/`skillsDir`/`referencesDir`/`scriptsDir` 的绝对路径，且不校验调用上下文是否有权获取。被提示注入的模型可借此枚举并读取插件自身源码（含 `PAYLOAD_CHECKSUMS`——所有捆绑文件的 SHA 哈希）与 `audit-baseline.json`（历史发现），哈希还能帮助攻击者验证其替换载荷能否通过完整性检查。

**建议修复**：
1. 默认不向模型返回绝对 `bundledDir`，只返回受限的虚拟目录列表。
2. `detail` 输出加每会话开关（仅用户显式发起的请求才返回）。
3. 把 `PAYLOAD_CHECKSUMS` 从模型可读路径中剥离（完整性验证放到非模型可见模块）。

## 发现 3（低）：`uninstall.sh`/`uninstall.ps1` 使用未经验证的 `$DSH_HOME`/`$dsh`

卸载脚本用未经验证的变量拼接 `rm -rf` 路径（可跟随符号链接）。低危（仅卸载时），建议一行 canonicalize 修复。

---

感谢作者的插件——门禁本身工作得很好，以上是审计提出的可加固点，供参考。
