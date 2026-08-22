# 深色/浅色主题下按钮文字不可读（brand-primary 反色变量陷阱）

## 现象

设置 → Security Audit 面板：
- **深色主题**：「Re-audit / 重新审计」按钮白底白字（`rgb(249,250,251)` 背景 + `rgb(249,250,251)` 文字），完全不可读
- **浅色主题**：「Audit all / 全部重新审计」等按钮对比度不足

## 根因

`buttonPrimary` 使用 `theme.accent`（= `var(--dsw-alias-brand-primary)`）作为背景，并硬编码 `color: "#fff"`。

DSH 的设计 token 中 `brand-primary` 是**反色变量**：
- 浅色主题：`brand-primary = bluish-1000`（深色）
- 深色主题：`brand-primary = bluish-50`（近白）

因此深色主题下背景变白而文字仍是硬编码 `#fff` → 白底白字。

另一个陷阱：`--dsw-alias-brand-primary-invert` 变量**并不与 `brand-primary` 反色配对**（深色主题下两者均为 bluish-50），不能用来做按钮文字色。

同类隐患：插件类型头像（avatar）的 fallback 背景 `KIND_COLOR[p.kind] || theme.accent` 在深色主题下同样白底白字（未知 kind 时）。

## 修复（已实测验证）

改用官方 New Session 按钮同款语义变量对（深浅主题自动配对）：

```js
buttonPrimary: {
    border: "1px solid var(--dsw-alias-border-l2, #e4e4e7)",
    background: "var(--dsw-alias-button-elevated-fill, #f4f4f5)",
    color: "var(--dsw-alias-label-primary, #1a1a1a)",
    ...
}
```

avatar fallback 改为固定品牌蓝 `#2f6fed`（与 KIND_COLOR 中 package 项一致）。

修复后 headless Chrome 实测（getComputedStyle）：

| 按钮 | 浅色模式 | 深色模式 |
|---|---|---|
| Re-audit | 白底 + 近黑字 rgb(15,17,21) | 灰底 rgb(67,69,74) + 白字 |
| Audit all | 透明底 + 深灰 rgb(97,102,107) | 透明底 + 浅灰 rgb(207,211,214) |

## 建议

DSH 第三方插件适配主题时，尽量避免使用 `brand-primary` 做按钮背景（除非同时动态判断主题）；优先使用 `button-elevated-fill` / `label-primary` / `bg-layer-2` 等自带主题配对的语义变量。这条经验对其他 DSH 插件开发者也有参考价值。
