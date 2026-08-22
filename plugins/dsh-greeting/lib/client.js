window.__ModuleLoader__.load({ id: "@dsh-external/dsh-greeting", factory: (require) => {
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
  installGreeting: () => installGreeting,
  name: () => name
});
module.exports = __toCommonJS(index_exports);

// src/client/styles.ts
var CSS = `
.dsh-greet {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  width: 100%;
  max-width: var(--dsh-composer-card-max-width, 748px);
  margin: 0 auto;
  padding: 0 24px;
  text-align: center;
  animation: dsh-greet-in 0.18s ease;
}
.dsh-greet-title {
  margin: 0;
  font-size: 15px;
  line-height: 22px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary, #e8ecf2);
}
.dsh-greet-sub {
  margin: 0;
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-secondary, #9aa4b5);
}
.dsh-greet-prompts {
  box-sizing: border-box;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  width: 100%;
  max-width: var(--dsh-composer-card-max-width, 748px);
  margin: 0 auto;
  padding: 0 24px;
  animation: dsh-greet-in 0.18s ease;
}
.dsh-greet-chip {
  padding: 6px 14px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(255, 255, 255, 0.08));
  border-radius: 999px;
  background: transparent;
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-secondary, #9aa4b5);
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
  transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease;
}
.dsh-greet-chip:hover {
  border-color: var(--dsw-alias-interactive-bg-hover, rgba(255, 255, 255, 0.08));
  background: var(--dsw-alias-interactive-bg-hover, rgba(255, 255, 255, 0.08));
  color: var(--dsw-alias-label-primary, #e8ecf2);
}
@keyframes dsh-greet-in {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
`;
var installed = false;
function installStyles() {
  if (installed || typeof document === "undefined") return () => {
  };
  const style = document.createElement("style");
  style.setAttribute("data-plugin", "@dsh-external/dsh-greeting");
  style.textContent = CSS;
  document.head.append(style);
  installed = true;
  return () => {
    style.remove();
    installed = false;
  };
}

// src/client/index.ts
var name = "dsh-greeting-client";
var inject = ["sessions", "conversation", "workspaces"];
var PROMPTS = [
  "\u7528 Python \u5199\u4E00\u4E2A\u6279\u91CF\u91CD\u547D\u540D\u6587\u4EF6\u7684\u811A\u672C",
  "\u7528\u901A\u4FD7\u7684\u6BD4\u55BB\u89E3\u91CA Transformer \u7684\u6CE8\u610F\u529B\u673A\u5236",
  "\u5E2E\u6211\u5199\u4E00\u4EFD\u5468\u62A5\uFF1A\u603B\u7ED3\u672C\u5468\u8FDB\u5C55\u4E0E\u4E0B\u5468\u8BA1\u5212",
  "\u5E2E\u6211\u5236\u5B9A\u4E00\u4E2A 30 \u5929\u5B66\u4E60\u8BA1\u5212\uFF0C\u6BCF\u5929\u6295\u5165 1 \u5C0F\u65F6",
  "\u5BF9\u6BD4\u4E24\u4E2A\u65B9\u6848\u7684\u4F18\u7F3A\u70B9\uFF0C\u5E2E\u6211\u505A\u51B3\u7B56",
  "\u5E2E\u6211\u6DA6\u8272\u4E00\u5C01\u90AE\u4EF6\uFF0C\u8BED\u6C14\u66F4\u4E13\u4E1A"
];
function greetingFor(now) {
  const hour = now.getHours();
  if (hour >= 5 && hour < 9) return "\u65E9\u4E0A\u597D";
  if (hour >= 9 && hour < 12) return "\u4E0A\u5348\u597D";
  if (hour >= 12 && hour < 14) return "\u4E2D\u5348\u597D";
  if (hour >= 14 && hour < 18) return "\u4E0B\u5348\u597D";
  if (hour >= 18 && hour < 23) return "\u665A\u4E0A\u597D";
  return "\u591C\u6DF1\u4E86";
}
function heroParts() {
  const seat = document.querySelector("[data-composer-seat]");
  if (seat === null) return null;
  const root = seat.closest("[data-phase]");
  if (root === null || root.getAttribute("data-phase") !== "hero") return null;
  const wrapper = seat.querySelector(":scope > [data-slot]");
  if (wrapper === null) return null;
  const stack = wrapper.firstElementChild;
  if (!(stack instanceof HTMLElement) || !(stack.firstElementChild instanceof SVGElement)) return null;
  return { stack };
}
function inputBarOf(stack) {
  const children = Array.from(stack.children);
  for (let i = children.length - 1; i >= 0; i--) {
    const child = children[i];
    if (child instanceof HTMLElement && child.querySelector("textarea") !== null) return child;
  }
  return null;
}
function composerTextarea() {
  return document.querySelector("[data-composer-seat] textarea");
}
function buildGreeting() {
  const block = document.createElement("div");
  block.className = "dsh-greet";
  block.setAttribute("data-dsh-greeting", "");
  const title = document.createElement("p");
  title.className = "dsh-greet-title";
  title.textContent = `${greetingFor(/* @__PURE__ */ new Date())}\uFF0C\u4ECA\u5929\u60F3\u804A\u70B9\u4EC0\u4E48\uFF1F`;
  const sub = document.createElement("p");
  sub.className = "dsh-greet-sub";
  sub.textContent = "\u8BD5\u8BD5\u63A8\u8350\u63D0\u793A\u8BCD\uFF0C\u6216\u76F4\u63A5\u5F00\u59CB\u8F93\u5165";
  block.append(title, sub);
  return block;
}
function buildPrompts(ctx) {
  const block = document.createElement("div");
  block.className = "dsh-greet-prompts";
  block.setAttribute("data-dsh-prompts", "");
  for (const prompt of PROMPTS) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "dsh-greet-chip";
    chip.textContent = prompt;
    chip.addEventListener("click", () => {
      onChipClick(ctx, prompt);
    });
    block.append(chip);
  }
  return block;
}
function draftByShell(ctx, id, text) {
  try {
    ctx.conversation.input.shell(id).setDraft(text);
    return true;
  } catch {
    return false;
  }
}
function rawFill(text) {
  const area = composerTextarea();
  if (area === null) return;
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
  if (setter !== void 0) setter.call(area, text);
  else area.value = text;
  area.dispatchEvent(new Event("input", { bubbles: true }));
  area.focus();
}
function waitForCurrent(ctx, timeoutMs) {
  const list = ctx.sessions.list;
  const seen = list.getSnapshot().current;
  if (seen !== void 0) return Promise.resolve(seen);
  return new Promise((resolve) => {
    let off;
    const timer = window.setTimeout(() => {
      off?.();
      resolve(void 0);
    }, timeoutMs);
    off = list.subscribe(() => {
      const id = list.getSnapshot().current;
      if (id === void 0) return;
      window.clearTimeout(timer);
      off?.();
      resolve(id);
    });
  });
}
function onChipClick(ctx, text) {
  const current = ctx.sessions.list.getSnapshot().current;
  if (current !== void 0) {
    if (!draftByShell(ctx, current, text)) rawFill(text);
    else composerTextarea()?.focus();
    return;
  }
  ctx.workspaces.startSession();
  void waitForCurrent(ctx, 5e3).then((id) => {
    if (id !== void 0 && draftByShell(ctx, id, text)) {
      composerTextarea()?.focus();
      return;
    }
    rawFill(text);
  });
}
function installGreeting(ctx) {
  let greeting = null;
  let prompts = null;
  const removeOwned = () => {
    greeting?.remove();
    prompts?.remove();
    greeting = null;
    prompts = null;
  };
  const sync = () => {
    const parts = heroParts();
    if (parts === null) {
      removeOwned();
      return;
    }
    const { stack } = parts;
    const inputBar = inputBarOf(stack);
    if (greeting === null || !stack.contains(greeting)) {
      if (greeting !== null) removeOwned();
      greeting = buildGreeting();
      prompts = buildPrompts(ctx);
    }
    if (prompts === null || !stack.contains(prompts)) {
      removeOwned();
      greeting = buildGreeting();
      prompts = buildPrompts(ctx);
    }
    const after = stack.children[1];
    if (greeting.previousElementSibling !== after) {
      stack.insertBefore(greeting, after === void 0 ? null : after.nextElementSibling);
    }
    if (inputBar !== null && prompts.nextElementSibling !== inputBar) {
      stack.insertBefore(prompts, inputBar);
    }
  };
  const observer = new MutationObserver(() => {
    sync();
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["data-phase"]
  });
  sync();
  return () => {
    observer.disconnect();
    removeOwned();
  };
}
function apply(ctx) {
  ctx.effect(() => installStyles(), "dsh-greeting: styles");
  ctx.effect(() => installGreeting(ctx), "dsh-greeting: hero greeting");
}
return module.exports; } });
//# sourceMappingURL=client.js.map
