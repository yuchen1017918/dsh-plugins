window.__ModuleLoader__.load({ id: "@dsh-external/dsh-context-menu", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.ts
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(index_exports);

// src/client/locales.ts
var NS = "dsh-context-menu";
var en = {
  "menu.copyText": "Copy text",
  "menu.copyMarkdown": "Copy Markdown",
  "menu.quote": "Quote into composer",
  "menu.branch": "Branch from here",
  "menu.branchRunning": "Branch from here (still running)",
  "menu.copyId": "Copy message ID",
  "menu.openSession": "Open session",
  "menu.forkSession": "Fork this session",
  "menu.copySessionId": "Copy session ID",
  "toast.copied": "Copied",
  "toast.quoteInserted": "Quote inserted",
  "toast.quoteCopied": "Composer unavailable \u2014 quote copied to clipboard",
  "toast.forkFailed": "Branch failed \u2014 turn may still be running",
  "toast.idCopied": "ID copied",
  "sel.copy": "Copy",
  "sel.quote": "Quote",
  "msg.edit": "Edit",
  "edit.cancel": "Cancel",
  "edit.send": "Send",
  "edit.count": "Edited {count}\xD7",
  "edit.prev": "Previous version",
  "edit.next": "Next version",
  "toast.sendFailed": "Send failed"
};
var zh = {
  "menu.copyText": "\u590D\u5236\u6587\u672C",
  "menu.copyMarkdown": "\u590D\u5236 Markdown",
  "menu.quote": "\u5F15\u7528\u5230\u8F93\u5165\u6846",
  "menu.branch": "\u4ECE\u6B64\u5904\u5206\u652F",
  "menu.branchRunning": "\u4ECE\u6B64\u5904\u5206\u652F\uFF08\u8FDB\u884C\u4E2D\uFF09",
  "menu.copyId": "\u590D\u5236\u6D88\u606F ID",
  "menu.openSession": "\u6253\u5F00\u4F1A\u8BDD",
  "menu.forkSession": "\u4ECE\u6B64\u4F1A\u8BDD\u5206\u652F",
  "menu.copySessionId": "\u590D\u5236\u4F1A\u8BDD ID",
  "toast.copied": "\u5DF2\u590D\u5236",
  "toast.quoteInserted": "\u5DF2\u63D2\u5165\u5F15\u7528",
  "toast.quoteCopied": "\u8F93\u5165\u6846\u4E0D\u53EF\u7528\uFF0C\u5F15\u7528\u5DF2\u590D\u5236\u5230\u526A\u8D34\u677F",
  "toast.forkFailed": "\u5206\u652F\u5931\u8D25\uFF1A\u8BE5\u56DE\u5408\u53EF\u80FD\u4ECD\u5728\u8FDB\u884C",
  "toast.idCopied": "ID \u5DF2\u590D\u5236",
  "sel.copy": "\u590D\u5236",
  "sel.quote": "\u5F15\u7528",
  "msg.edit": "\u4FEE\u6539",
  "edit.cancel": "\u53D6\u6D88",
  "edit.send": "\u53D1\u9001",
  "edit.count": "\u5DF2\u4FEE\u6539 {count} \u6B21",
  "edit.prev": "\u4E0A\u4E00\u4E2A\u7248\u672C",
  "edit.next": "\u4E0B\u4E00\u4E2A\u7248\u672C",
  "toast.sendFailed": "\u53D1\u9001\u5931\u8D25"
};

// src/client/styles.ts
var CSS2 = `
.dsh-ctxmenu {
  position: fixed;
  z-index: 1200;
  box-sizing: border-box;
  min-width: 200px;
  max-width: 320px;
  max-height: calc(100vh - 16px);
  overflow-y: auto;
  padding: 4px;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--dsw-alias-border-inverted, rgba(255, 255, 255, 0.12));
  border-radius: 12px;
  background: var(--dsw-specific-menu, #232c3d);
  box-shadow: var(--dsw-shadow-lv3, 0 12px 32px rgba(0, 0, 0, 0.45));
  color: var(--dsw-alias-label-primary, #e8ecf2);
  font-size: 14px;
  line-height: 22px;
}
.dsh-ctxmenu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 34px;
  padding: 6px 10px;
  border: none;
  border-radius: 8px;
  background: transparent;
  cursor: pointer;
  font: inherit;
  color: inherit;
  text-align: left;
}
.dsh-ctxmenu-item:hover:not(:disabled),
.dsh-ctxmenu-item.dsh-ctxmenu-highlighted {
  background: var(--dsw-alias-interactive-bg-hover, rgba(255, 255, 255, 0.08));
}
.dsh-ctxmenu-item:disabled {
  color: var(--dsw-alias-label-tertiary, #6b7482);
  cursor: default;
}
.dsh-ctxmenu-item.dsh-ctxmenu-danger {
  color: var(--dsw-alias-state-error-primary, #f2718b);
}
.dsh-ctxmenu-item.dsh-ctxmenu-danger:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover-danger, rgba(242, 113, 139, 0.16));
}
.dsh-ctxmenu-icon {
  display: inline-flex;
  flex: none;
  width: 16px;
  height: 16px;
  color: var(--dsw-alias-label-tertiary, #8b95a5);
}
.dsh-ctxmenu-item:hover:not(:disabled) .dsh-ctxmenu-icon,
.dsh-ctxmenu-item.dsh-ctxmenu-highlighted .dsh-ctxmenu-icon {
  color: inherit;
}
.dsh-ctxmenu-sep {
  flex: none;
  height: 1px;
  margin: 4px 8px;
  background: var(--dsw-alias-border-l2, rgba(255, 255, 255, 0.08));
}
.dsh-ctxmenu-toast {
  position: fixed;
  left: 50%;
  bottom: 28px;
  transform: translateX(-50%);
  z-index: 1300;
  padding: 6px 14px;
  border: 1px solid var(--dsw-alias-border-inverted, rgba(255, 255, 255, 0.12));
  border-radius: 999px;
  background: var(--dsw-specific-menu, #232c3d);
  box-shadow: var(--dsw-shadow-lv3, 0 12px 32px rgba(0, 0, 0, 0.45));
  color: var(--dsw-alias-label-primary, #e8ecf2);
  font-size: 13px;
  line-height: 20px;
  pointer-events: none;
  opacity: 0;
  transform: translateX(-50%) translateY(6px);
  transition: opacity 0.16s ease, transform 0.16s ease;
}
.dsh-ctxmenu-toast.dsh-ctxmenu-toast-visible {
  opacity: 1;
  transform: translateX(-50%) translateY(0);
}
.dsh-seltool {
  position: fixed;
  z-index: 1190;
  display: flex;
  gap: 2px;
  padding: 4px;
  border: 1px solid var(--dsw-alias-border-inverted, rgba(255, 255, 255, 0.12));
  border-radius: 10px;
  background: var(--dsw-specific-menu, #232c3d);
  box-shadow: var(--dsw-shadow-lv3, 0 12px 32px rgba(0, 0, 0, 0.45));
  color: var(--dsw-alias-label-primary, #e8ecf2);
  font-size: 13px;
  line-height: 18px;
  user-select: none;
  -webkit-user-select: none;
  opacity: 0;
  transform: translateY(4px);
  transition: opacity 0.12s ease, transform 0.12s ease;
  pointer-events: none;
}
.dsh-seltool.dsh-seltool-visible {
  opacity: 1;
  transform: none;
  pointer-events: auto;
}
.dsh-seltool-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 9px;
  border: none;
  border-radius: 7px;
  background: transparent;
  cursor: pointer;
  font: inherit;
  color: inherit;
}
.dsh-seltool-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(255, 255, 255, 0.08));
}
.dsh-seltool-icon {
  display: inline-flex;
  flex: none;
  width: 14px;
  height: 14px;
  color: var(--dsw-alias-label-tertiary, #8b95a5);
}
.dsh-seltool-btn:hover .dsh-seltool-icon {
  color: inherit;
}
.dsh-editbox {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: min(560px, 100%);
  box-sizing: border-box;
  padding: 8px;
  border: 1px solid var(--dsw-alias-border-inverted, rgba(255, 255, 255, 0.12));
  border-radius: 12px;
  background: var(--dsw-specific-menu, #232c3d);
  box-shadow: var(--dsw-shadow-lv3, 0 12px 32px rgba(0, 0, 0, 0.45));
  color: var(--dsw-alias-label-primary, #e8ecf2);
  font-size: 14px;
  line-height: 20px;
}
.dsh-editbox-head {
  display: flex;
  align-items: center;
  gap: 6px;
}
.dsh-editbox-arrow {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-tertiary, #8b95a5);
  cursor: pointer;
}
.dsh-editbox-arrow:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, rgba(255, 255, 255, 0.08));
  color: inherit;
}
.dsh-editbox-arrow:disabled {
  opacity: 0.4;
  cursor: default;
}
.dsh-editbox-meta {
  margin-left: auto;
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary, #8b95a5);
}
.dsh-editbox-input {
  width: 100%;
  min-height: 88px;
  resize: vertical;
  padding: 8px 10px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(255, 255, 255, 0.1));
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 14px;
  line-height: 20px;
  box-sizing: border-box;
}
.dsh-editbox-input:focus-visible {
  outline: none;
  border-color: var(--dsw-static-deepseek-400, #679efe);
}
.dsh-editbox-foot {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
.dsh-editbox-btn {
  padding: 5px 12px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(255, 255, 255, 0.1));
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-primary, #e8ecf2);
  font: inherit;
  font-size: 13px;
  line-height: 18px;
  cursor: pointer;
}
.dsh-editbox-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(255, 255, 255, 0.08));
}
.dsh-editbox-btn-primary {
  background: var(--dsw-alias-interactive-bg-hover, rgba(255, 255, 255, 0.08));
}
.dsh-editbox-btn-primary:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(255, 255, 255, 0.12));
}
.dsh-editcount {
  align-self: center;
  font-size: 11px;
  line-height: 1;
  color: var(--dsw-alias-label-tertiary, #8b95a5);
}
`;
var installed = false;
function installStyles() {
  if (installed || typeof document === "undefined") return;
  const style = document.createElement("style");
  style.setAttribute("data-plugin-css", "dsh-context-menu");
  style.textContent = CSS2;
  document.head.append(style);
  installed = true;
}

// src/client/menu.ts
var ICONS = {
  copy: '<rect x="6.5" y="6.5" width="6" height="6" rx="1.2"/><path d="M9.5 6.5V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v3.5a1 1 0 0 0 1 1h1.5"/>',
  markdown: '<path d="M4 3.5A1.5 1.5 0 0 1 5.5 2h5L13 4.5v8A1.5 1.5 0 0 1 11.5 14h-6A1.5 1.5 0 0 1 4 12.5z"/><path d="M10.5 2v2.5H13"/><path d="M8 6.5v4M6 9l2 2 2-2"/>',
  quote: '<path d="M3 6.8a1.3 1.3 0 0 1 1.3-1.3h.9v1.9H4.3v1.1h2.4V11H3z"/><path d="M8.9 6.8a1.3 1.3 0 0 1 1.3-1.3h.9v1.9h-.9v1.1h2.4V11h-3.7z"/>',
  branch: '<circle cx="4.5" cy="4" r="1.6"/><circle cx="4.5" cy="12" r="1.6"/><circle cx="11.5" cy="4.5" r="1.6"/><path d="M4.5 5.6v4.8M4.5 7.5c3.2 0 3.9-1.8 6.5-1.8"/>',
  id: '<path d="M6.2 4 5.2 12M10.8 4 9.8 12M4.4 6.8h7.2M4 9.6h7.2"/>',
  open: '<path d="M3 8.5h9M8.8 4.8 12.3 8.5 8.8 12.2"/>',
  session: '<path d="M3 4.5A1.5 1.5 0 0 1 4.5 3h7A1.5 1.5 0 0 1 13 4.5v5A1.5 1.5 0 0 1 11.5 11H7.4L3.5 13.6V11A1.5 1.5 0 0 1 2 9.5z"/>',
  "chevron-left": '<path d="M10 4 5.5 8 10 12"/>',
  "chevron-right": '<path d="M6 4l4.5 4L6 12"/>'
};
var SVG_NS = "http://www.w3.org/2000/svg";
function createMenuIcon(name2, size = 16) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.3");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = ICONS[name2];
  return svg;
}
function iconSvg(name2) {
  return createMenuIcon(name2);
}
function isSeparator(entry) {
  return "separator" in entry;
}
var ContextMenuHost = class {
  root = null;
  buttons = [];
  entries = [];
  highlighted = -1;
  disposers = [];
  open(x, y, entries) {
    this.close();
    if (entries.length === 0) return;
    this.entries = entries;
    this.ensureRoot();
    for (const entry of entries) {
      if (isSeparator(entry)) {
        const sep = document.createElement("div");
        sep.className = "dsh-ctxmenu-sep";
        sep.setAttribute("role", "separator");
        this.root.append(sep);
        this.buttons.push(null);
        continue;
      }
      const button = document.createElement("button");
      button.type = "button";
      button.className = "dsh-ctxmenu-item";
      if (entry.danger === true) button.classList.add("dsh-ctxmenu-danger");
      button.setAttribute("role", "menuitem");
      if (entry.disabled === true) button.disabled = true;
      if (entry.icon !== void 0) {
        const wrap = document.createElement("span");
        wrap.className = "dsh-ctxmenu-icon";
        wrap.append(iconSvg(entry.icon));
        button.append(wrap);
      }
      const label = document.createElement("span");
      label.textContent = entry.label;
      button.append(label);
      const index = this.buttons.length;
      button.addEventListener("mouseenter", () => {
        this.setHighlight(index);
      });
      button.addEventListener("click", (e) => {
        e.stopPropagation();
        this.close();
        if (entry.disabled !== true) entry.onSelect();
      });
      this.root.append(button);
      this.buttons.push(button);
    }
    const rect = this.root.getBoundingClientRect();
    const margin = 8;
    const left = Math.min(x, window.innerWidth - rect.width - margin);
    const top = Math.min(y, window.innerHeight - rect.height - margin);
    this.root.style.left = `${Math.max(margin, left)}px`;
    this.root.style.top = `${Math.max(margin, top)}px`;
    this.installGlobalDisposers();
  }
  close() {
    if (this.root === null) return;
    for (const dispose of this.disposers) dispose();
    this.disposers = [];
    this.root.remove();
    this.root = null;
    this.buttons = [];
    this.entries = [];
    this.highlighted = -1;
  }
  ensureRoot() {
    if (this.root !== null) return;
    const root = document.createElement("div");
    root.className = "dsh-ctxmenu";
    root.setAttribute("role", "menu");
    root.setAttribute("data-dsh-context-menu", "");
    document.body.append(root);
    this.root = root;
  }
  setHighlight(index) {
    if (index === this.highlighted) return;
    if (this.highlighted >= 0) {
      const prev = this.buttons[this.highlighted];
      if (prev !== void 0 && prev !== null) prev.classList.remove("dsh-ctxmenu-highlighted");
    }
    this.highlighted = index;
    if (index >= 0) {
      const next = this.buttons[index];
      if (next !== void 0 && next !== null) next.classList.add("dsh-ctxmenu-highlighted");
    }
  }
  move(delta) {
    if (this.buttons.length === 0) return;
    let index = this.highlighted + delta;
    let guard = 0;
    while (guard++ < this.buttons.length) {
      if (index < 0) index = this.buttons.length - 1;
      if (index >= this.buttons.length) index = 0;
      const candidate = this.buttons[index];
      if (candidate !== void 0 && candidate !== null && !candidate.disabled) break;
      index += delta;
    }
    this.setHighlight(index);
  }
  installGlobalDisposers() {
    const onPointerDown = (e) => {
      if (this.root === null) return;
      const target = e.target;
      if (target instanceof Node && this.root.contains(target)) return;
      this.close();
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        this.close();
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        this.move(1);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        this.move(-1);
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        const target = this.buttons[this.highlighted];
        if (target !== void 0 && target !== null && !target.disabled) {
          const entry = this.entries[this.highlighted];
          this.close();
          if (entry !== void 0 && !isSeparator(entry) && entry.disabled !== true) entry.onSelect();
        }
      }
    };
    const onScroll = () => {
      this.close();
    };
    const onBlur = () => {
      this.close();
    };
    const onResize = () => {
      this.close();
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("blur", onBlur);
    window.addEventListener("resize", onResize);
    this.disposers = [
      () => document.removeEventListener("pointerdown", onPointerDown, true),
      () => document.removeEventListener("keydown", onKeyDown, true),
      () => window.removeEventListener("scroll", onScroll, true),
      () => window.removeEventListener("blur", onBlur),
      () => window.removeEventListener("resize", onResize)
    ];
  }
};
var contextMenu = new ContextMenuHost();
var toastTimer;
var toastEl = null;
function showToast(text) {
  if (toastEl === null) {
    toastEl = document.createElement("div");
    toastEl.className = "dsh-ctxmenu-toast";
    document.body.append(toastEl);
  }
  toastEl.textContent = text;
  void toastEl.offsetWidth;
  toastEl.classList.add("dsh-ctxmenu-toast-visible");
  if (toastTimer !== void 0) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl?.classList.remove("dsh-ctxmenu-toast-visible");
  }, 1400);
}
async function copyToClipboard(text) {
  try {
    if (navigator.clipboard !== void 0 && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.append(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    textarea.remove();
    return ok;
  } catch {
    return false;
  }
}

// src/client/composer.ts
var QUOTE_SELECTOR = "[data-composer-seat] textarea";
function quoted(text) {
  return text.split("\n").map((line) => `> ${line}`).join("\n");
}
function setTextareaValue(el, value) {
  const prototype = window.HTMLTextAreaElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
  if (setter !== void 0) setter.call(el, value);
  else el.value = value;
  el.dispatchEvent(new Event("input", { bubbles: true }));
}
async function quoteIntoComposer(text) {
  if (text.trim() === "") return "missing";
  const textarea = document.querySelector(QUOTE_SELECTOR);
  if (textarea === null || textarea.disabled || textarea.readOnly) {
    const ok = await copyToClipboard(quoted(text));
    return ok ? "copied" : "missing";
  }
  const current = textarea.value;
  const block = quoted(text);
  const next = current === "" || current.endsWith("\n") ? current + block : `${current}
${block}`;
  setTextareaValue(textarea, next);
  textarea.focus({ preventScroll: true });
  return "inserted";
}

// src/client/message-actions.ts
function textFromUserData(data) {
  const content = data?.content;
  if (content === void 0) return "";
  return content.filter((block) => block?.type === "text" && typeof block.text === "string").map((block) => block.text).join("\n");
}
function textFromAssistantData(data) {
  const blocks = data?.blocks;
  if (blocks === void 0) return "";
  return blocks.filter((block) => block?.kind === "text" && typeof block.text === "string").map((block) => block.text).join("\n\n");
}
function renderedText(row) {
  const clone = row.cloneNode(true);
  for (const button of clone.querySelectorAll("button")) button.remove();
  for (const el of clone.querySelectorAll('[class*="actions"]')) el.remove();
  return (clone.textContent ?? "").replace(/\s+/g, " ").trim();
}
function branchSeqOf(node, kind) {
  if (kind === "turn-tail") {
    const closing = node.data?.closing;
    return closing?.finalNode?.seq;
  }
  return node.anchorSeq;
}
function resolveMessage(ctx, sessionId, row) {
  const key = row.dataset.chatAnchorKey ?? "";
  const kind = row.dataset.chatFlowKind ?? "unknown";
  let node;
  if (sessionId !== void 0 && key !== "") {
    const scoped = ctx.sessions.scope(sessionId);
    const face = ctx.sessions.sessionOf(scoped);
    node = face?.getSnapshot().chat?.nodes?.get(key);
  }
  const data = node?.data;
  let rawText;
  switch (kind) {
    case "user":
    case "steering": {
      const text = textFromUserData(data);
      rawText = text === "" ? void 0 : text;
      break;
    }
    case "assistant": {
      const text = textFromAssistantData(data);
      rawText = text === "" ? void 0 : text;
      break;
    }
    default:
      rawText = void 0;
  }
  const branchSeq = node === void 0 ? void 0 : branchSeqOf(node, kind);
  const running = kind === "assistant" && data?.status === "running";
  const branchBlocked = kind === "turn-tail" && data?.branchUnavailable === true;
  const branchable = branchSeq !== void 0 && !running && !branchBlocked && kind !== "steering";
  const info = {
    kind,
    key,
    renderedText: renderedText(row),
    branchable
  };
  if (rawText !== void 0) info.rawText = rawText;
  if (node?.anchorSeq !== void 0) info.anchorSeq = node.anchorSeq;
  if (node?.id !== void 0) info.nodeId = node.id;
  if (branchSeq !== void 0) info.branchSeq = branchSeq;
  return info;
}
async function forkFrom(ctx, t, sessionId, atSeq) {
  try {
    const childId = await ctx.sessions.fork({ sessionId, atSeq, increaseTitle: true });
    ctx.sessions.open(childId);
  } catch {
    showToast(t("toast.forkFailed"));
  }
}
function openMessageMenu(ctx, t, row, x, y) {
  const info = resolveMessage(ctx, ctx.sessions.list.getSnapshot().current, row);
  const entries = [];
  const copyRendered = {
    label: t("menu.copyText"),
    icon: "copy",
    onSelect: () => {
      void copyToClipboard(info.renderedText).then((ok) => {
        if (ok) showToast(t("toast.copied"));
      });
    }
  };
  const raw = info.rawText;
  if (info.kind === "user" || info.kind === "steering") {
    if (raw !== void 0) {
      entries.push({
        label: t("menu.copyText"),
        icon: "copy",
        onSelect: () => {
          void copyToClipboard(raw).then((ok) => {
            if (ok) showToast(t("toast.copied"));
          });
        }
      });
    } else {
      entries.push(copyRendered);
    }
    if (raw !== void 0) {
      entries.push({
        label: t("menu.quote"),
        icon: "quote",
        onSelect: () => {
          void quoteIntoComposer(raw).then((result) => {
            if (result === "inserted") showToast(t("toast.quoteInserted"));
            else if (result === "copied") showToast(t("toast.quoteCopied"));
          });
        }
      });
    }
  } else if (info.kind === "assistant") {
    entries.push(copyRendered);
    if (raw !== void 0) {
      entries.push({
        label: t("menu.copyMarkdown"),
        icon: "markdown",
        onSelect: () => {
          void copyToClipboard(raw).then((ok) => {
            if (ok) showToast(t("toast.copied"));
          });
        }
      });
      entries.push({
        label: t("menu.quote"),
        icon: "quote",
        onSelect: () => {
          void quoteIntoComposer(raw).then((result) => {
            if (result === "inserted") showToast(t("toast.quoteInserted"));
            else if (result === "copied") showToast(t("toast.quoteCopied"));
          });
        }
      });
    }
  } else {
    entries.push(copyRendered);
  }
  const sessionId = ctx.sessions.list.getSnapshot().current;
  if (info.branchable && sessionId !== void 0 && info.branchSeq !== void 0) {
    const branchSeq = info.branchSeq;
    entries.push({ separator: true });
    entries.push({
      label: t("menu.branch"),
      icon: "branch",
      onSelect: () => {
        void forkFrom(ctx, t, sessionId, branchSeq);
      }
    });
  }
  entries.push({ separator: true });
  const idLabel = info.anchorSeq === void 0 ? `${info.key}` : `${info.key} \xB7 #${info.anchorSeq}`;
  entries.push({
    label: t("menu.copyId"),
    icon: "id",
    onSelect: () => {
      void copyToClipboard(idLabel).then((ok) => {
        if (ok) showToast(t("toast.idCopied"));
      });
    }
  });
  contextMenu.open(x, y, entries);
}

// src/client/session-actions.ts
function summaries(ctx) {
  const snapshot = ctx.sessions.list.getSnapshot();
  return Object.values(snapshot.byId ?? {});
}
function resolveSession(ctx, row) {
  const text = (row.textContent ?? "").replace(/\s+/g, " ").trim();
  if (text === "") return void 0;
  let best;
  let bestLength = -1;
  let ties = 0;
  for (const summary of summaries(ctx)) {
    const title = summary.displayTitle.trim();
    if (title === "" || !text.includes(title)) continue;
    if (title.length === bestLength) ties += 1;
    if (title.length > bestLength) {
      best = summary;
      bestLength = title.length;
      ties = 0;
    }
  }
  return best !== void 0 && ties === 0 ? best : void 0;
}
async function forkSession(ctx, t, sessionId) {
  try {
    const childId = await ctx.sessions.fork({ sessionId, increaseTitle: true });
    ctx.sessions.open(childId);
  } catch {
    showToast(t("toast.forkFailed"));
  }
}
function openSessionMenu(ctx, t, session, x, y) {
  const snapshot = ctx.sessions.list.getSnapshot();
  const current = snapshot.current;
  const entries = [];
  entries.push({
    label: t("menu.openSession"),
    icon: "open",
    disabled: current === session.id,
    onSelect: () => {
      ctx.sessions.open(session.id);
    }
  });
  entries.push({
    label: t("menu.forkSession"),
    icon: "branch",
    disabled: session.blank === true,
    onSelect: () => {
      void forkSession(ctx, t, session.id);
    }
  });
  entries.push({ separator: true });
  entries.push({
    label: t("menu.copySessionId"),
    icon: "id",
    onSelect: () => {
      void copyToClipboard(session.id).then((ok) => {
        if (ok) showToast(t("toast.idCopied"));
      });
    }
  });
  contextMenu.open(x, y, entries);
}

// src/client/selection-toolbar.ts
var CHAT_PANE_SELECTOR = "[data-chat-flow], [data-conversation-scroll]";
function elementOf(node) {
  if (node === null) return null;
  return node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
}
function usableRange(selection) {
  if (selection.isCollapsed || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(selection.rangeCount - 1);
  const ancestor = elementOf(range.commonAncestorContainer);
  if (ancestor === null || ancestor.closest(CHAT_PANE_SELECTOR) === null) return null;
  if (ancestor.closest("textarea, input") !== null) return null;
  const rect = range.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return null;
  return range;
}
var SelectionToolbar = class {
  root = null;
  copyButton = null;
  quoteButton = null;
  visible = false;
  contains(target) {
    return this.root !== null && target instanceof Node && this.root.contains(target);
  }
  show(range, text, t) {
    this.ensureRoot(t);
    const root = this.root;
    const rect = range.getBoundingClientRect();
    const width = root.offsetWidth;
    const height = root.offsetHeight;
    const margin = 8;
    const left = Math.max(margin, Math.min(rect.left + rect.width / 2 - width / 2, window.innerWidth - width - margin));
    let top = rect.top - height - margin;
    if (top < margin) top = rect.bottom + margin;
    root.style.left = `${left}px`;
    root.style.top = `${top}px`;
    if (!this.visible) {
      void root.offsetWidth;
      root.classList.add("dsh-seltool-visible");
      this.visible = true;
    }
    this.currentText = text;
  }
  hide() {
    if (this.root === null) return;
    this.root.classList.remove("dsh-seltool-visible");
    this.visible = false;
    this.currentText = void 0;
  }
  /** Text captured at the last show; consumed by the quote action. */
  currentText;
  ensureRoot(t) {
    if (this.root !== null) return;
    const root = document.createElement("div");
    root.className = "dsh-seltool";
    root.setAttribute("role", "toolbar");
    root.setAttribute("aria-label", "selection actions");
    root.setAttribute("data-dsh-sel-toolbar", "");
    root.addEventListener("pointerdown", (e) => {
      e.preventDefault();
    });
    this.copyButton = this.createButton(t("sel.copy"), "copy", () => {
      const text = this.currentText ?? window.getSelection()?.toString() ?? "";
      void copyToClipboard(text).then((ok) => {
        if (ok) showToast(t("toast.copied"));
      });
    });
    this.quoteButton = this.createButton(t("sel.quote"), "quote", () => {
      const text = this.currentText ?? window.getSelection()?.toString() ?? "";
      if (text.trim() === "") return;
      void quoteIntoComposer(text).then((result) => {
        if (result === "inserted") showToast(t("toast.quoteInserted"));
        else if (result === "copied") showToast(t("toast.quoteCopied"));
      });
      window.getSelection()?.removeAllRanges();
      this.hide();
    });
    root.append(this.copyButton, this.quoteButton);
    document.body.append(root);
    this.root = root;
  }
  createButton(label, icon, onSelect) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "dsh-seltool-btn";
    const iconWrap = document.createElement("span");
    iconWrap.className = "dsh-seltool-icon";
    iconWrap.append(createMenuIcon(icon, 14));
    const labelEl = document.createElement("span");
    labelEl.className = "dsh-seltool-label";
    labelEl.textContent = label;
    button.append(iconWrap, labelEl);
    button.addEventListener("click", (e) => {
      e.stopPropagation();
      onSelect();
    });
    return button;
  }
  syncLabels(t) {
    const copyLabel = this.copyButton?.querySelector(".dsh-seltool-label");
    if (copyLabel !== null && copyLabel !== void 0) copyLabel.textContent = t("sel.copy");
    const quoteLabel = this.quoteButton?.querySelector(".dsh-seltool-label");
    if (quoteLabel !== null && quoteLabel !== void 0) quoteLabel.textContent = t("sel.quote");
  }
  dispose() {
    this.root?.remove();
    this.root = null;
    this.copyButton = null;
    this.quoteButton = null;
    this.visible = false;
    this.currentText = void 0;
  }
};
var toolbar = new SelectionToolbar();
function installSelectionToolbar(t) {
  const evaluate = () => {
    const selection = window.getSelection();
    if (selection === null) {
      toolbar.hide();
      return;
    }
    const range = usableRange(selection);
    if (range === null) {
      toolbar.hide();
      return;
    }
    const text = selection.toString();
    if (text.trim() === "") {
      toolbar.hide();
      return;
    }
    toolbar.show(range, text, t);
  };
  const onSelectionChange = () => {
    evaluate();
  };
  const onPointerDown = (e) => {
    if (toolbar.contains(e.target)) return;
    toolbar.hide();
  };
  const onKeyDown = (e) => {
    if (e.key === "Escape") toolbar.hide();
  };
  const onScroll = () => {
    toolbar.hide();
  };
  const onScrollEnd = () => {
    evaluate();
  };
  document.addEventListener("selectionchange", onSelectionChange);
  document.addEventListener("pointerdown", onPointerDown, true);
  document.addEventListener("keydown", onKeyDown, true);
  window.addEventListener("scroll", onScroll, true);
  window.addEventListener("scrollend", onScrollEnd);
  return () => {
    document.removeEventListener("selectionchange", onSelectionChange);
    document.removeEventListener("pointerdown", onPointerDown, true);
    document.removeEventListener("keydown", onKeyDown, true);
    window.removeEventListener("scroll", onScroll, true);
    window.removeEventListener("scrollend", onScrollEnd);
    toolbar.dispose();
  };
}

// src/client/edit-button.ts
var EDIT_FLAG = "data-dsh-edit-btn";
var EDITBOX_FLAG = "data-dsh-editbox";
var BADGE_FLAG = "data-dsh-edit-badge";
var USER_ROW_SELECTOR = '[data-chat-anchor-key][data-chat-flow-kind="user"]';
var STORAGE_KEY = "dsh-context-menu:edits";
var MAX_VERSIONS = 20;
var EDIT_ICON_PATH = "M9.94076 1.34942C10.7047 0.90231 11.6503 0.902415 12.4143 1.34942C12.7061 1.52015 12.9688 1.79118 13.3104 2.13284C13.6521 2.47448 13.9231 2.73721 14.0939 3.02894C14.5408 3.79294 14.5409 4.73856 14.0939 5.50251C13.9231 5.79415 13.652 6.05704 13.3104 6.39861L6.65932 13.0497C6.28068 13.4284 6.00695 13.7108 5.66543 13.9097C5.32391 14.1085 4.94315 14.2074 4.42705 14.3498L3.24394 14.6761C2.77527 14.8054 2.34538 14.9262 2.00131 14.9684C1.65196 15.0112 1.17964 15.0013 0.810764 14.6325C0.441921 14.2637 0.432107 13.7913 0.47486 13.442C0.517035 13.0979 0.6379 12.668 0.767181 12.1993L1.09352 11.0162C1.23588 10.5001 1.33481 10.1193 1.5336 9.77784C1.7325 9.43632 2.0149 9.1626 2.39355 8.78395L9.04466 2.13284C9.38625 1.79126 9.64911 1.52016 9.94076 1.34942ZM15.5427 14.8398H7.55223L8.96707 13.425H15.5427V14.8398ZM3.39382 9.78422C2.965 10.213 2.84244 10.3436 2.75709 10.49C2.67183 10.6366 2.61862 10.8079 2.45733 11.3925L2.13099 12.5756C2.00183 13.0439 1.92194 13.3419 1.88863 13.5536C2.10041 13.5204 2.39872 13.4416 2.86764 13.3123L4.05075 12.9859C4.63544 12.8246 4.80669 12.7715 4.95323 12.6862C5.09968 12.6008 5.23022 12.4783 5.65905 12.0494L10.721 6.98644L8.45577 4.72121L3.39382 9.78422ZM11.7 2.57079C11.3774 2.38198 10.9777 2.38198 10.6551 2.57079C10.5602 2.62647 10.4487 2.72931 10.0449 3.13311L9.45604 3.72094L11.7213 5.98617L12.3102 5.39833C12.7139 4.99457 12.8168 4.88307 12.8725 4.78818C13.0613 4.46561 13.0612 4.06585 12.8725 3.74326C12.8169 3.64827 12.7146 3.53752 12.3102 3.13311C11.9057 2.72863 11.795 2.6264 11.7 2.57079Z";
var EditStateStore = class _EditStateStore {
  states = /* @__PURE__ */ new Map();
  storageCache = null;
  /** Map key: session + node key (node keys are only unique per session). */
  static mapKey(sessionId, key) {
    return `${sessionId}|${key}`;
  }
  loadStorage() {
    if (this.storageCache !== null) return this.storageCache;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === null) return {};
      const parsed = JSON.parse(raw);
      return parsed !== null && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  get(sessionId, key, original) {
    const mapKey = _EditStateStore.mapKey(sessionId, key);
    const existing = this.states.get(mapKey);
    if (existing !== void 0) return existing;
    const stored = this.loadStorage()[mapKey];
    const versions = Array.isArray(stored) && stored.length > 0 ? stored.slice(0, MAX_VERSIONS) : [original];
    const state = {
      sessionId,
      key,
      versions,
      index: versions.length - 1,
      draft: versions[versions.length - 1] ?? original,
      open: false
    };
    this.states.set(mapKey, state);
    return state;
  }
  /** Persist versions after a successful edit-send. */
  persist(state) {
    try {
      const stored = this.loadStorage();
      stored[_EditStateStore.mapKey(state.sessionId, state.key)] = state.versions.slice(-MAX_VERSIONS);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    } catch {
    }
  }
  closeAllExcept(sessionId, key) {
    const keep = _EditStateStore.mapKey(sessionId, key);
    for (const [mapKey, state] of this.states) {
      if (mapKey !== keep) state.open = false;
    }
  }
};
var states = new EditStateStore();
function editBox(state, t, onSend, onCancel) {
  const box = document.createElement("div");
  box.className = "dsh-editbox";
  box.setAttribute(EDITBOX_FLAG, "");
  const head = document.createElement("div");
  head.className = "dsh-editbox-head";
  const prevBtn = document.createElement("button");
  prevBtn.type = "button";
  prevBtn.className = "dsh-editbox-arrow";
  prevBtn.title = t("edit.prev");
  prevBtn.setAttribute("aria-label", t("edit.prev"));
  prevBtn.append(createMenuIcon("chevron-left", 14));
  const nextBtn = document.createElement("button");
  nextBtn.type = "button";
  nextBtn.className = "dsh-editbox-arrow";
  nextBtn.title = t("edit.next");
  nextBtn.setAttribute("aria-label", t("edit.next"));
  nextBtn.append(createMenuIcon("chevron-right", 14));
  const meta = document.createElement("span");
  meta.className = "dsh-editbox-meta";
  head.append(prevBtn, nextBtn, meta);
  const input = document.createElement("textarea");
  input.className = "dsh-editbox-input";
  input.rows = 4;
  input.value = state.draft;
  input.setAttribute("aria-label", t("msg.edit"));
  input.addEventListener("input", () => {
    state.draft = input.value;
  });
  const foot = document.createElement("div");
  foot.className = "dsh-editbox-foot";
  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.className = "dsh-editbox-btn";
  cancelBtn.textContent = t("edit.cancel");
  cancelBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    onCancel(state);
  });
  const sendBtn = document.createElement("button");
  sendBtn.type = "button";
  sendBtn.className = "dsh-editbox-btn dsh-editbox-btn-primary";
  sendBtn.textContent = t("edit.send");
  sendBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    onSend(state);
  });
  foot.append(cancelBtn, sendBtn);
  const refresh = () => {
    const count = state.versions.length - 1;
    meta.textContent = count > 0 ? `${t("edit.count", { count })} \xB7 v${state.index + 1}/${state.versions.length}` : `v${state.index + 1}/${state.versions.length}`;
    prevBtn.disabled = state.index <= 0;
    nextBtn.disabled = state.index >= state.versions.length - 1;
  };
  prevBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (state.index <= 0) return;
    state.index -= 1;
    state.draft = state.versions[state.index] ?? state.draft;
    input.value = state.draft;
    refresh();
  });
  nextBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (state.index >= state.versions.length - 1) return;
    state.index += 1;
    state.draft = state.versions[state.index] ?? state.draft;
    input.value = state.draft;
    refresh();
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      onSend(state);
    }
  });
  refresh();
  box.append(head, input, foot);
  return box;
}
function editCountBadge(t, count) {
  const badge = document.createElement("span");
  badge.className = "dsh-editcount";
  badge.setAttribute(BADGE_FLAG, "");
  badge.textContent = t("edit.count", { count });
  return badge;
}
function editButton(t, onSelect) {
  const button = document.createElement("button");
  button.type = "button";
  const label = t("msg.edit");
  button.setAttribute("aria-label", label);
  button.title = label;
  button.setAttribute(EDIT_FLAG, "");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("fill", "none");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", EDIT_ICON_PATH);
  path.setAttribute("fill", "currentColor");
  svg.append(path);
  button.append(svg);
  button.addEventListener("click", (e) => {
    e.stopPropagation();
    onSelect();
  });
  return button;
}
function showEditBox(row) {
  for (const child of Array.from(row.children)) {
    if (child instanceof HTMLElement && !child.hasAttribute(EDITBOX_FLAG)) child.style.display = "none";
  }
}
function hideEditBox(row) {
  for (const child of Array.from(row.children)) {
    if (child instanceof HTMLElement) {
      if (child.hasAttribute(EDITBOX_FLAG)) child.remove();
      else child.style.display = "";
    }
  }
}
function syncRow(ctx, row, t) {
  const key = row.dataset.chatAnchorKey;
  if (key === void 0 || key === "") return;
  const sessionId = ctx.sessions.list.getSnapshot().current;
  if (sessionId === void 0) return;
  const actions = row.querySelector('[class*="actions"]');
  if (actions === null) return;
  const copyButton = actions.querySelector("button");
  if (copyButton === null) return;
  const info = resolveMessage(ctx, sessionId, row);
  const original = info.rawText ?? info.renderedText;
  const state = states.get(sessionId, key, original);
  let button = actions.querySelector(`[${EDIT_FLAG}]`);
  if (button === null) {
    button = editButton(t, () => {
      state.sessionId = ctx.sessions.list.getSnapshot().current ?? state.sessionId;
      state.draft = state.versions[state.index] ?? state.draft;
      state.open = true;
      states.closeAllExcept(state.sessionId, key);
      syncRow(ctx, row, t);
    });
    button.className = copyButton.className;
    copyButton.insertAdjacentElement("afterend", button);
  }
  const count = state.versions.length - 1;
  let badge = actions.querySelector(`[${BADGE_FLAG}]`);
  if (count > 0) {
    if (badge === null) {
      badge = editCountBadge(t, count);
      button.insertAdjacentElement("afterend", badge);
    } else {
      badge.textContent = t("edit.count", { count });
    }
  } else if (badge !== null) {
    badge.remove();
  }
  if (state.open) {
    let box = row.querySelector(`[${EDITBOX_FLAG}]`);
    if (box === null) {
      box = editBox(
        state,
        t,
        (current) => {
          void sendEdited(ctx, t, current);
        },
        (current) => {
          current.open = false;
          hideEditBox(row);
        }
      );
      row.append(box);
    }
    showEditBox(row);
  } else if (row.querySelector(`[${EDITBOX_FLAG}]`) !== null) {
    hideEditBox(row);
  }
}
async function sendEdited(ctx, t, state) {
  const text = state.draft.trimEnd();
  if (text.trim() === "") return;
  if (text !== state.versions[state.versions.length - 1]) {
    state.versions.push(text);
    state.index = state.versions.length - 1;
    states.persist(state);
  }
  state.open = false;
  const row = document.querySelector(`[data-chat-anchor-key="${CSS.escape(state.key)}"]`);
  if (row !== null) {
    hideEditBox(row);
    syncRow(ctx, row, t);
  }
  try {
    const scoped = ctx.sessions.scope(state.sessionId);
    if (scoped === void 0) throw new Error("session scope unavailable");
    await scoped.conversation.send(text);
  } catch {
    showToast(t("toast.sendFailed"));
  }
}
function installUserMessageEditButtons(ctx, t) {
  const strip = () => {
    for (const el of document.querySelectorAll(`[${EDIT_FLAG}], [${BADGE_FLAG}], [${EDITBOX_FLAG}]`)) el.remove();
  };
  strip();
  const tryInject = (row) => {
    if (row instanceof HTMLElement) syncRow(ctx, row, t);
  };
  const scan = (root) => {
    for (const row of root.querySelectorAll(USER_ROW_SELECTOR)) tryInject(row);
  };
  scan(document);
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node instanceof Element) {
          if (node.matches(USER_ROW_SELECTOR)) tryInject(node);
          scan(node);
        }
      }
      if (mutation.target instanceof Element) {
        const row = mutation.target.matches(USER_ROW_SELECTOR) ? mutation.target : mutation.target.closest(USER_ROW_SELECTOR);
        if (row !== null) tryInject(row);
      }
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
  return () => {
    observer.disconnect();
    strip();
  };
}

// src/client/index.ts
var name = "dsh-context-menu-client";
var inject = ["sessions", "locale", "conversation"];
function selectionContainsTarget(selection, target) {
  for (let i = 0; i < selection.rangeCount; i++) {
    const range = selection.getRangeAt(i);
    if (range !== null && typeof range.intersectsNode === "function" && range.intersectsNode(target)) return true;
  }
  return false;
}
function currentSessionId(ctx) {
  return ctx.sessions.list.getSnapshot().current;
}
function openBlankMenu(ctx, t, sessionId, x, y) {
  const entries = [{
    label: t("menu.copySessionId"),
    icon: "id",
    onSelect: () => {
      void copyToClipboard(sessionId).then((ok) => {
        if (ok) showToast(t("toast.idCopied"));
      });
    }
  }];
  contextMenu.open(x, y, entries);
}
function onContextMenu(ctx, t, event) {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const selection = window.getSelection();
  if (selection !== null && !selection.isCollapsed && selectionContainsTarget(selection, target)) return;
  const messageRow = target.closest("[data-chat-anchor-key]");
  if (messageRow !== null) {
    event.preventDefault();
    openMessageMenu(ctx, t, messageRow, event.clientX, event.clientY);
    return;
  }
  const treeitem = target.closest('[role="treeitem"]');
  if (treeitem !== null) {
    const session = resolveSession(ctx, treeitem);
    if (session !== void 0) {
      event.preventDefault();
      openSessionMenu(ctx, t, session, event.clientX, event.clientY);
    }
    return;
  }
  if (target.closest("[data-composer-seat]") !== null) return;
  const chatPane = target.closest("[data-chat-flow], [data-conversation-scroll]");
  if (chatPane !== null) {
    const sessionId = currentSessionId(ctx);
    if (sessionId !== void 0) {
      event.preventDefault();
      openBlankMenu(ctx, t, sessionId, event.clientX, event.clientY);
    }
  }
}
function apply(ctx) {
  ctx.effect(() => installStyles(), "dsh-context-menu: styles");
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), "dsh-context-menu: locale");
  const t = ctx.locale.bind(NS);
  ctx.effect(() => {
    const handler = (event) => {
      onContextMenu(ctx, t, event);
    };
    document.addEventListener("contextmenu", handler, true);
    return () => {
      document.removeEventListener("contextmenu", handler, true);
    };
  }, "dsh-context-menu: contextmenu delegate");
  ctx.effect(() => installSelectionToolbar(t), "dsh-context-menu: selection toolbar");
  ctx.effect(() => installUserMessageEditButtons(ctx, t), "dsh-context-menu: user-message edit buttons");
}
return module.exports; } });
//# sourceMappingURL=client.js.map
