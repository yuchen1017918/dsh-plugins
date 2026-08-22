window.__ModuleLoader__.load({ id: "@dsh-external/dsh-skills-panel", factory: (require) => {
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

// src/client/workspace-controller.ts
var SkillsMcpController = class {
  snapshot = { open: false };
  listeners = /* @__PURE__ */ new Set();
  getSnapshot = () => this.snapshot;
  subscribe = (listener) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  open() {
    this.setOpen(true);
  }
  close() {
    this.setOpen(false);
  }
  toggle() {
    this.setOpen(!this.snapshot.open);
  }
  setOpen(open) {
    if (this.snapshot.open === open) return;
    this.snapshot = { open };
    for (const listener of [...this.listeners]) listener();
  }
};

// src/client/sidebar-panel.tsx
var import_react2 = require("react");
var import_client = require("react-dom/client");

// src/client/PanelView.tsx
var import_react = require("react");
var import_jsx_runtime = require("react/jsx-runtime");
function Switch({ t, checked, pending, label, onToggle }) {
  const cls = ["dsh-skillspanel-switch"];
  if (checked) cls.push("is-on");
  if (pending) cls.push("is-pending");
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "button",
    {
      type: "button",
      role: "switch",
      "aria-checked": checked,
      "aria-label": label,
      title: pending ? t("row.applying") : label,
      className: cls.join(" "),
      disabled: pending,
      onClick: onToggle,
      children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-skillspanel-switch-knob" })
    }
  );
}
function SkillRowItem({ t, skill, pending, onToggle }) {
  const cls = ["dsh-skillspanel-row"];
  if (skill.disabled) cls.push("is-off");
  if (pending) cls.push("is-pending");
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { className: cls.join(" "), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-skillspanel-row-main", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-skillspanel-row-title", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: skill.name }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-skillspanel-badge", title: t("skills.source"), children: skill.source })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "dsh-skillspanel-row-desc", children: skill.description || t("skills.noDescription") })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      Switch,
      {
        t,
        checked: !skill.disabled,
        pending,
        label: t(skill.disabled ? "skills.enable" : "skills.disable", { name: skill.name }),
        onToggle
      }
    )
  ] });
}
function endpointOf(server) {
  if (server.url !== "") return server.url;
  if (server.command !== "") return server.command;
  return server.transport !== "" ? server.transport : "\u2014";
}
function McpRowItem({ t, server, pending, onToggle }) {
  const cls = ["dsh-skillspanel-row"];
  if (server.disabled) cls.push("is-off");
  if (pending) cls.push("is-pending");
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { className: cls.join(" "), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-skillspanel-row-main", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-skillspanel-row-title", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: server.serverName }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-skillspanel-badge", children: server.transport !== "" ? server.transport : "mcp" }),
        !server.managed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-skillspanel-badge is-warn", title: t("mcp.unmanaged"), children: t("mcp.unmanagedShort") }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "dsh-skillspanel-row-desc", title: `${t("mcp.entryId")}: ${server.id}`, children: endpointOf(server) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      Switch,
      {
        t,
        checked: !server.disabled,
        pending,
        label: t(server.disabled ? "mcp.enable" : "mcp.disable", { name: server.serverName }),
        onToggle
      }
    )
  ] });
}
function ToggleIcon() {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { viewBox: "0 0 16 16", width: "22", height: "22", fill: "none", stroke: "currentColor", strokeWidth: "1.3", strokeLinecap: "round", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", { x: "1.5", y: "4.5", width: "13", height: "7", rx: "3.5" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "11", cy: "8", r: "2.4", fill: "currentColor", stroke: "none" })
  ] });
}
function writebackActionLabel(t, action) {
  if (action === "updated") return t("writeback.action.updated");
  if (action === "skipped") return t("writeback.action.skipped");
  if (action === "failed") return t("writeback.action.failed");
  return t("writeback.none");
}
function PanelView({ t, usePanelState, refresh, setSkillEnabled, setMcpEnabled }) {
  const snapshot = usePanelState((s) => s);
  const state = snapshot.state;
  const [pendingKeys, setPendingKeys] = (0, import_react.useState)(/* @__PURE__ */ new Set());
  const toggleSkill = async (skill) => {
    if (pendingKeys.has(`skill:${skill.name}`)) return;
    setPendingKeys(new Set(pendingKeys).add(`skill:${skill.name}`));
    await setSkillEnabled(skill.name, skill.disabled);
    setPendingKeys((prev) => {
      const next = new Set(prev);
      next.delete(`skill:${skill.name}`);
      return next;
    });
  };
  const toggleMcp = async (server) => {
    if (pendingKeys.has(`mcp:${server.id}`)) return;
    setPendingKeys(new Set(pendingKeys).add(`mcp:${server.id}`));
    await setMcpEnabled(server.id, server.disabled);
    setPendingKeys((prev) => {
      const next = new Set(prev);
      next.delete(`mcp:${server.id}`);
      return next;
    });
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-skillspanel-shell", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { className: "dsh-skillspanel-header", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-skillspanel-heading", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-skillspanel-logo", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ToggleIcon, {}) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-skillspanel-kicker", children: t("header.eyebrow") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: t("header.title") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("header.subtitle") })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-skillspanel-header-actions", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "dsh-skillspanel-button dsh-skillspanel-button--ghost", onClick: () => {
        void refresh();
      }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { viewBox: "0 0 16 16", width: "13", height: "13", fill: "none", stroke: "currentColor", strokeWidth: "1.4", strokeLinecap: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v2.4h-2.4" }) }),
        t("actions.refresh")
      ] }) })
    ] }),
    snapshot.status === "loading" && state === null ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-skillspanel-centered", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-skillspanel-loader", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { viewBox: "0 0 16 16", width: "18", height: "18", fill: "none", stroke: "currentColor", strokeWidth: "1.4", strokeLinecap: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M13.5 8a5.5 5.5 0 1 1-1.6-3.9" }) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: t("state.loading") })
    ] }) : snapshot.status === "error" && state === null ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-skillspanel-centered", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-skillspanel-error-icon", children: "!" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: t("state.unavailable") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: snapshot.error }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "dsh-skillspanel-button dsh-skillspanel-button--primary", onClick: () => {
        void refresh();
      }, children: t("actions.retry") })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      snapshot.status === "error" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-skillspanel-inline-error", children: snapshot.error }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "dsh-skillspanel-section", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-skillspanel-section-heading", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: t("writeback.title") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("writeback.hint") })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: state.writeback.enabled ? "dsh-skillspanel-count" : "dsh-skillspanel-count is-off", children: state.writeback.enabled ? t("writeback.on") : t("writeback.off") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-skillspanel-writeback", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-skillspanel-writeback-meta", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: state.writeback.lastAt !== "" ? state.writeback.lastAt : "\u2014" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: writebackActionLabel(t, state.writeback.lastAction) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("writeback.counts", { runs: state.writeback.runs, failures: state.writeback.failures }) })
          ] }),
          state.writeback.lastSummary !== "" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "dsh-skillspanel-writeback-summary", children: state.writeback.lastSummary }) : null
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "dsh-skillspanel-section", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-skillspanel-section-heading", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: t("skills.title") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("skills.hint", { count: state.skills.length }) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsh-skillspanel-count", children: [
            state.skills.filter((skill) => skill.disabled).length,
            " / ",
            state.skills.length
          ] })
        ] }),
        state.skills.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", { className: "dsh-skillspanel-list", children: state.skills.map((skill) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          SkillRowItem,
          {
            t,
            skill,
            pending: pendingKeys.has(`skill:${skill.name}`),
            onToggle: () => {
              void toggleSkill(skill);
            }
          },
          skill.name
        )) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-skillspanel-empty", children: t("skills.empty") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "dsh-skillspanel-section", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-skillspanel-section-heading", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: t("mcp.title") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("mcp.hint") })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsh-skillspanel-count", children: [
            state.mcpServers.filter((server) => server.disabled).length,
            " / ",
            state.mcpServers.length
          ] })
        ] }),
        state.mcpServers.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", { className: "dsh-skillspanel-list", children: state.mcpServers.map((server) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          McpRowItem,
          {
            t,
            server,
            pending: pendingKeys.has(`mcp:${server.id}`),
            onToggle: () => {
              void toggleMcp(server);
            }
          },
          server.id
        )) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-skillspanel-empty", children: t("mcp.empty") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "dsh-skillspanel-footnote", children: t("mcp.footnote", { path: state.patchPath }) })
      ] })
    ] })
  ] });
}

// src/client/sidebar-panel.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
var CONVERSATION_COLUMN_SELECTOR = '[data-pane="conversation"], [class*="centerCol"]';
var ACTIVE_ATTR = "data-dsh-skills-panel-active";
var TASKBOARD_ACTIVE_ATTR = "data-dsh-taskboard-active";
var SSH_ACTIVE_ATTR = "data-dsh-ssh-active";
var MNEMON_ACTIVE_ATTR = "data-dsh-mnemon-active";
var AUTOMATION_ACTIVE_ATTR = "data-dsh-automation-active";
var COST_ACTIVE_ATTR = "data-dsh-cost-panel-active";
var ACTIVATE_EVENT = "dsh-panel-activate";
var SIDEBAR_CONTEXT_SELECTOR = '[class*="sessionRow"], [class*="projectRow"], [class*="searchResultRow"], [class*="searchResultWorkspace"], [class*="newSession"]';
function PanelCloseButton({ t, onClose }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    "button",
    {
      type: "button",
      className: "dsh-skillspanel-sidebar-panel-close",
      "aria-label": t("panel.close"),
      title: t("panel.close"),
      onClick: onClose,
      children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("svg", { viewBox: "0 0 16 16", width: "14", height: "14", fill: "none", stroke: "currentColor", strokeWidth: "1.4", strokeLinecap: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M4 4l8 8M12 4l-8 8" }) })
    }
  );
}
function Panel({ t, runtime, onClose }) {
  const usePanelState = (selector) => (0, import_react2.useSyncExternalStore)(
    runtime.source.subscribe,
    () => selector(runtime.source.getSnapshot()),
    () => selector(runtime.source.getSnapshot())
  );
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-skillspanel-sidebar-panel", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      PanelView,
      {
        t,
        usePanelState,
        refresh: runtime.refresh,
        setSkillEnabled: runtime.setSkillEnabled,
        setMcpEnabled: runtime.setMcpEnabled
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(PanelCloseButton, { t, onClose })
  ] });
}
function conversationColumn() {
  return document.querySelector(CONVERSATION_COLUMN_SELECTOR) ?? void 0;
}
function mountPanel(controller, t, createRuntime) {
  let root;
  let container;
  let columnPositionRestore;
  const ensure = () => {
    if (container !== void 0 && container.isConnected) return;
    if (container !== void 0) {
      root?.unmount();
      root = void 0;
      container = void 0;
    }
    if (!controller.getSnapshot().open) return;
    const column = conversationColumn();
    if (column === void 0) return;
    if (getComputedStyle(column).position === "static") {
      column.style.position = "relative";
      columnPositionRestore = { column, position: "" };
    }
    container = document.createElement("div");
    container.dataset.dshSkillsPanelView = "";
    container.className = "dsh-skillspanel-sidebar-panel-host";
    column.append(container);
    root = (0, import_client.createRoot)(container);
    const runtime = createRuntime();
    void runtime.refresh();
    root.render(/* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Panel, { t, runtime, onClose: () => {
      controller.close();
    } }));
  };
  const waitObserver = new MutationObserver(ensure);
  waitObserver.observe(document.body, { childList: true, subtree: true });
  let suppressCompatibilityClose = false;
  const applyActive = () => {
    if (!controller.getSnapshot().open) {
      document.documentElement.removeAttribute(ACTIVE_ATTR);
      if (container !== void 0) {
        root?.unmount();
        root = void 0;
        container.remove();
        container = void 0;
      }
      if (columnPositionRestore !== void 0) {
        columnPositionRestore.column.style.position = columnPositionRestore.position;
        columnPositionRestore = void 0;
      }
      return;
    }
    suppressCompatibilityClose = true;
    document.dispatchEvent(new CustomEvent(ACTIVATE_EVENT, { detail: "ssh" }));
    document.dispatchEvent(new CustomEvent(ACTIVATE_EVENT, { detail: "taskboard" }));
    document.dispatchEvent(new CustomEvent(ACTIVATE_EVENT, { detail: "automation" }));
    document.dispatchEvent(new CustomEvent(ACTIVATE_EVENT, { detail: "mnemon" }));
    suppressCompatibilityClose = false;
    document.documentElement.removeAttribute(TASKBOARD_ACTIVE_ATTR);
    document.documentElement.removeAttribute(SSH_ACTIVE_ATTR);
    document.documentElement.removeAttribute(MNEMON_ACTIVE_ATTR);
    document.documentElement.removeAttribute(AUTOMATION_ACTIVE_ATTR);
    document.documentElement.removeAttribute(COST_ACTIVE_ATTR);
    document.documentElement.setAttribute(ACTIVE_ATTR, "");
    document.dispatchEvent(new CustomEvent(ACTIVATE_EVENT, { detail: "skills-panel" }));
    ensure();
  };
  const onOtherPanelActivate = (event) => {
    if (suppressCompatibilityClose || !controller.getSnapshot().open) return;
    const detail = event.detail;
    if (detail === "taskboard" || detail === "ssh" || detail === "automation" || detail === "mnemon" || detail === "cost-panel") controller.close();
  };
  const onSidebarContextClick = (event) => {
    if (!controller.getSnapshot().open) return;
    const target = event.target;
    if (target instanceof Element && target.closest(SIDEBAR_CONTEXT_SELECTOR) !== null) controller.close();
  };
  const unsubscribe = controller.subscribe(applyActive);
  document.addEventListener("click", onSidebarContextClick, true);
  document.addEventListener(ACTIVATE_EVENT, onOtherPanelActivate);
  applyActive();
  return () => {
    unsubscribe();
    document.removeEventListener("click", onSidebarContextClick, true);
    document.removeEventListener(ACTIVATE_EVENT, onOtherPanelActivate);
    waitObserver.disconnect();
    document.documentElement.removeAttribute(ACTIVE_ATTR);
    root?.unmount();
    container?.remove();
    if (columnPositionRestore !== void 0) {
      columnPositionRestore.column.style.position = columnPositionRestore.position;
      columnPositionRestore = void 0;
    }
  };
}

// src/client/sidebar-entry.ts
var FAMILY_SELECTOR = "[data-dsh-taskboard-entry], [data-dsh-ssh-entry], [data-dsh-mnemon-entry], [data-dsh-automation-entry], [data-dsh-cost-panel-entry], [data-dsh-skills-panel-entry]";
function sidebarRoot() {
  const column = document.querySelector('[data-pane="sidebar"], [class*="sidebarCol"]');
  if (column === null) return void 0;
  return column.querySelector('[class*="logoRow"]')?.parentElement ?? column.firstElementChild;
}
function newSessionButton(root) {
  const nested = root.querySelector('button[class*="newSession"]');
  if (nested !== null) return nested;
  for (const child of root.children) {
    if (child.tagName === "BUTTON") return child;
  }
  return void 0;
}
function createToggleIcon() {
  const ns = "http://www.w3.org/2000/svg";
  const icon = document.createElementNS(ns, "svg");
  const attrs = {
    viewBox: "0 0 16 16",
    width: "14",
    height: "14",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.3",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true"
  };
  for (const [key, value] of Object.entries(attrs)) icon.setAttribute(key, value);
  const rail = document.createElementNS(ns, "rect");
  rail.setAttribute("x", "1.5");
  rail.setAttribute("y", "4.5");
  rail.setAttribute("width", "13");
  rail.setAttribute("height", "7");
  rail.setAttribute("rx", "3.5");
  const knob = document.createElementNS(ns, "circle");
  knob.setAttribute("cx", "11");
  knob.setAttribute("cy", "8");
  knob.setAttribute("r", "2.4");
  knob.setAttribute("fill", "currentColor");
  knob.setAttribute("stroke", "none");
  icon.append(rail, knob);
  return icon;
}
function createEntry(controller, t) {
  const entry = document.createElement("button");
  entry.type = "button";
  entry.dataset.dshSkillsPanelEntry = "";
  entry.className = "dsh-skillspanel-sidebar-entry";
  const icon = document.createElement("span");
  icon.className = "dsh-skillspanel-sidebar-entry-icon";
  icon.append(createToggleIcon());
  const label = document.createElement("span");
  label.className = "dsh-skillspanel-sidebar-entry-label";
  entry.append(icon, label);
  entry.addEventListener("click", () => {
    controller.toggle();
  });
  return { entry, label };
}
function placeEntry(root, entry) {
  const button = newSessionButton(root);
  if (button === void 0) return false;
  if (entry.parentElement === root) return true;
  const row = button.closest('[class*="logoRow"]');
  const base = row !== null && row.parentElement === root ? row : button;
  const family = Array.from(root.children).filter(
    (element) => element instanceof HTMLElement && element.matches(FAMILY_SELECTOR)
  );
  const anchor = family.at(-1)?.nextElementSibling ?? base.nextElementSibling;
  root.insertBefore(entry, anchor);
  return true;
}
function mountPanelSidebarEntry(controller, t, subscribeLocale) {
  const { entry, label } = createEntry(controller, t);
  let root;
  let placed = false;
  const syncLabel = () => {
    const text = t("sidebar.entry");
    if (entry.getAttribute("aria-label") !== text) entry.setAttribute("aria-label", text);
    if (entry.title !== text) entry.title = text;
    if (label.textContent !== text) label.textContent = text;
  };
  const rootObserver = new MutationObserver(() => {
    if (root === void 0 || !root.isConnected) {
      placed = false;
      tryPlace();
      return;
    }
    if (!root.contains(entry)) placed = placeEntry(root, entry);
  });
  const tryPlace = () => {
    syncLabel();
    if (root !== void 0 && !root.isConnected) {
      rootObserver.disconnect();
      root = void 0;
      placed = false;
    }
    if (placed && document.body.contains(entry)) return;
    if (placed) {
      rootObserver.disconnect();
      root = void 0;
      placed = false;
    }
    root ??= sidebarRoot();
    if (root === void 0) return;
    placed = placeEntry(root, entry);
    if (placed) rootObserver.observe(root, { childList: true, subtree: true });
  };
  const waitObserver = new MutationObserver(tryPlace);
  waitObserver.observe(document.body, { childList: true, subtree: true });
  const syncActive = () => {
    if (controller.getSnapshot().open) entry.dataset.active = "true";
    else delete entry.dataset.active;
  };
  const unsubscribe = controller.subscribe(syncActive);
  const unsubscribeLocale = subscribeLocale?.(syncLabel) ?? (() => {
  });
  syncActive();
  tryPlace();
  return () => {
    waitObserver.disconnect();
    rootObserver.disconnect();
    unsubscribe();
    unsubscribeLocale();
    entry.remove();
  };
}

// src/client/runtime.ts
var log = (...args) => {
  try {
    console.log("[dsh-skills-panel]", ...args);
  } catch {
  }
};
var passCodec = { parse: (value) => value };
function parseState(value) {
  if (value === null || typeof value !== "object") {
    throw new Error("skillsMcpPanel state is not an object");
  }
  const raw = value;
  const skills = [];
  for (const item of Array.isArray(raw.skills) ? raw.skills : []) {
    if (item === null || typeof item !== "object") continue;
    const row = item;
    skills.push({
      name: typeof row.name === "string" ? row.name : "",
      description: typeof row.description === "string" ? row.description : "",
      whenToUse: typeof row.whenToUse === "string" ? row.whenToUse : "",
      source: typeof row.source === "string" ? row.source : "",
      provider: typeof row.provider === "string" ? row.provider : "",
      modelInvocable: row.modelInvocable === true,
      userInvocable: row.userInvocable === true,
      disabled: row.disabled === true
    });
  }
  const mcpServers = [];
  for (const item of Array.isArray(raw.mcpServers) ? raw.mcpServers : []) {
    if (item === null || typeof item !== "object") continue;
    const row = item;
    mcpServers.push({
      id: typeof row.id === "string" ? row.id : "",
      pluginName: typeof row.pluginName === "string" ? row.pluginName : "",
      serverName: typeof row.serverName === "string" ? row.serverName : "",
      transport: typeof row.transport === "string" ? row.transport : "",
      url: typeof row.url === "string" ? row.url : "",
      command: typeof row.command === "string" ? row.command : "",
      disabled: row.disabled === true,
      managed: row.managed === true
    });
  }
  const writebackRaw = raw.writeback;
  const writeback = writebackRaw !== null && typeof writebackRaw === "object" ? (() => {
    const row = writebackRaw;
    return {
      enabled: row.enabled === true,
      lastAction: typeof row.lastAction === "string" ? row.lastAction : "none",
      lastSummary: typeof row.lastSummary === "string" ? row.lastSummary : "",
      lastAt: typeof row.lastAt === "string" ? row.lastAt : "",
      runs: typeof row.runs === "number" ? row.runs : 0,
      failures: typeof row.failures === "number" ? row.failures : 0
    };
  })() : { enabled: false, lastAction: "none", lastSummary: "", lastAt: "", runs: 0, failures: 0 };
  return {
    ok: raw.ok === true,
    message: typeof raw.message === "string" ? raw.message : "",
    skills,
    mcpServers,
    patchPath: typeof raw.patchPath === "string" ? raw.patchPath : "",
    writeback
  };
}
var CONTRIBUTION = {
  package: "@dsh-external/dsh-skills-panel",
  descriptors: [
    {
      id: "@dsh-external/dsh-skills-panel#skillsMcpPanel/getState",
      service: "skillsMcpPanel",
      namespace: "skillsMcpPanel",
      method: "getState",
      invocation: { kind: "direct" },
      parameters: [
        { name: "sessionId", wire: "sessionId", source: "json", codec: { mode: "strict", typeSymbol: "dsh-skills-panel#String", schema: passCodec } }
      ],
      result: { mode: "strict", typeSymbol: "dsh-skills-panel#PanelState", schema: { parse: parseState } }
    },
    {
      id: "@dsh-external/dsh-skills-panel#skillsMcpPanel/setSkillEnabled",
      service: "skillsMcpPanel",
      namespace: "skillsMcpPanel",
      method: "setSkillEnabled",
      invocation: { kind: "direct" },
      parameters: [
        { name: "sessionId", wire: "sessionId", source: "json", codec: { mode: "strict", typeSymbol: "dsh-skills-panel#String", schema: passCodec } },
        { name: "name", wire: "name", source: "json", codec: { mode: "strict", typeSymbol: "dsh-skills-panel#String", schema: passCodec } },
        { name: "enabled", wire: "enabled", source: "json", codec: { mode: "strict", typeSymbol: "dsh-skills-panel#Boolean", schema: passCodec } }
      ],
      result: { mode: "strict", typeSymbol: "dsh-skills-panel#PanelState", schema: { parse: parseState } }
    },
    {
      id: "@dsh-external/dsh-skills-panel#skillsMcpPanel/setMcpEnabled",
      service: "skillsMcpPanel",
      namespace: "skillsMcpPanel",
      method: "setMcpEnabled",
      invocation: { kind: "direct" },
      parameters: [
        { name: "sessionId", wire: "sessionId", source: "json", codec: { mode: "strict", typeSymbol: "dsh-skills-panel#String", schema: passCodec } },
        { name: "id", wire: "id", source: "json", codec: { mode: "strict", typeSymbol: "dsh-skills-panel#String", schema: passCodec } },
        { name: "enabled", wire: "enabled", source: "json", codec: { mode: "strict", typeSymbol: "dsh-skills-panel#Boolean", schema: passCodec } }
      ],
      result: { mode: "strict", typeSymbol: "dsh-skills-panel#PanelState", schema: { parse: parseState } }
    }
  ]
};
var RETRY_DELAY_MS = 5e3;
var MCP_APPLY_DELAY_MS = 1200;
function createPanelRuntime(ctx) {
  const currentSessionId = () => ctx.sessions.current ?? "";
  let snapshot = { status: "loading", error: null, state: null };
  const listeners = /* @__PURE__ */ new Set();
  let reloading = false;
  let retryTimer;
  let mounted = false;
  const emit = (next) => {
    snapshot = next;
    for (const listener of [...listeners]) listener();
  };
  const getRemote = () => {
    if (typeof ctx.get !== "function") {
      log("ctx.get is missing from the client context");
      return void 0;
    }
    try {
      const service = ctx.get("remote.skillsMcpPanel");
      if (service === void 0 || service === null) {
        log("remote.skillsMcpPanel service not registered yet");
        return void 0;
      }
      return service;
    } catch (error) {
      log('ctx.get("remote.skillsMcpPanel") threw:', error);
      return void 0;
    }
  };
  const unwrap = (result) => {
    if (result === null || typeof result !== "object" || result.ok !== true) {
      throw new Error(result?.error?.message ?? "skillsMcpPanel call failed");
    }
    return result.value ?? null;
  };
  const call = async () => {
    const remote = getRemote();
    if (remote === void 0) throw new Error("remote.skillsMcpPanel unavailable (host not loaded)");
    const result = await remote.getState(currentSessionId());
    log("getState result:", result);
    return unwrap(result);
  };
  const scheduleRetry = () => {
    if (retryTimer !== void 0) return;
    retryTimer = setTimeout(() => {
      retryTimer = void 0;
      void reload();
    }, RETRY_DELAY_MS);
  };
  const reload = async () => {
    if (reloading) return;
    reloading = true;
    const prev = snapshot;
    try {
      const state = await call();
      if (state !== null) emit({ status: "ready", error: null, state });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      log("reload failed:", message);
      emit({ status: "error", error: message, state: prev.state });
      scheduleRetry();
    } finally {
      reloading = false;
    }
  };
  const toggle = async (method, key, enabled) => {
    try {
      const remote = getRemote();
      if (remote === void 0) throw new Error("remote.skillsMcpPanel unavailable (host not loaded)");
      const result = await remote[method](currentSessionId(), key, enabled);
      log(`${method} result:`, result);
      const state = unwrap(result);
      if (state !== null) emit({ status: "ready", error: null, state });
      if (method === "setMcpEnabled") {
        setTimeout(() => {
          void reload();
        }, MCP_APPLY_DELAY_MS);
      }
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      log(`${method} failed:`, message);
      emit({ status: "error", error: message, state: snapshot.state });
      scheduleRetry();
      return false;
    }
  };
  const mount = async () => {
    if (mounted) return;
    mounted = true;
    try {
      await ctx.remote.$mount(CONTRIBUTION);
    } catch (error) {
      log("remote.$mount failed:", error);
      mounted = false;
      scheduleRetry();
    }
  };
  void mount();
  return {
    source: {
      subscribe: (listener) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
      getSnapshot: () => snapshot
    },
    refresh: reload,
    setSkillEnabled: (name2, enabled) => toggle("setSkillEnabled", name2, enabled),
    setMcpEnabled: (id, enabled) => toggle("setMcpEnabled", id, enabled)
  };
}

// src/client/locales.ts
var NS = "dsh-skills-panel";
var zh = {
  "sidebar.entry": "Skills \u4E0E MCP",
  "panel.close": "\u5173\u95ED",
  "header.eyebrow": "\u80FD\u529B\u5F00\u5173\u5DE5\u4F5C\u53F0",
  "header.title": "Skills \u4E0E MCP",
  "header.subtitle": "\u7EDF\u4E00\u7BA1\u7406\u5DF2\u6302\u8F7D\u7684 Skills \u4E0E MCP \u670D\u52A1\u5668\uFF1A\u5173\u95ED\u540E\u7ACB\u5373\u4ECE\u6A21\u578B\u53EF\u7528\u76EE\u5F55\u4E2D\u79FB\u9664\uFF0C\u968F\u65F6\u53EF\u6062\u590D",
  "actions.refresh": "\u5237\u65B0",
  "actions.retry": "\u91CD\u8BD5",
  "state.loading": "\u6B63\u5728\u52A0\u8F7D\u80FD\u529B\u6E05\u5355\u2026",
  "state.unavailable": "Skills \u4E0E MCP \u670D\u52A1\u4E0D\u53EF\u7528",
  "row.applying": "\u6B63\u5728\u5E94\u7528\u2026",
  "skills.title": "Skills",
  "skills.hint": "\u5171 {count} \u4E2A\u5DF2\u6302\u8F7D\u6280\u80FD\uFF0C\u7981\u7528\u540E\u6A21\u578B\u5C06\u770B\u4E0D\u5230\u4E5F\u65E0\u6CD5\u8C03\u7528\u5B83",
  "skills.source": "\u53D1\u73B0\u6765\u6E90",
  "skills.noDescription": "\uFF08\u65E0\u63CF\u8FF0\uFF09",
  "skills.enable": "\u542F\u7528\u6280\u80FD {name}",
  "skills.disable": "\u7981\u7528\u6280\u80FD {name}",
  "skills.empty": "\u6CA1\u6709\u53D1\u73B0\u4EFB\u4F55 skill\u3002\u628A SKILL.md \u76EE\u5F55\u653E\u8FDB ~/.dsh/skills/ \u6216\u9879\u76EE .dsh/skills/ \u5373\u53EF\u6302\u8F7D\u3002",
  "mcp.title": "MCP \u670D\u52A1\u5668",
  "mcp.hint": "\u6BCF\u4E2A\u670D\u52A1\u5668\u5BF9\u5E94\u4E00\u4E2A\u8FDE\u63A5\u5B9E\u4F8B\uFF0C\u7981\u7528\u4F1A\u65AD\u5F00\u8FDE\u63A5\u5E76\u6CE8\u9500\u5176\u5168\u90E8\u5DE5\u5177",
  "mcp.entryId": "Loader \u6761\u76EE",
  "mcp.unmanaged": "\u8BE5\u6761\u76EE\u7F3A\u5C11\u53EF\u7528 id\uFF0C\u65E0\u6CD5\u901A\u8FC7\u9762\u677F\u7981\u7528\uFF08\u8BF7\u68C0\u67E5 cordis.patch.yml\uFF09",
  "mcp.unmanagedShort": "\u4E0D\u53EF\u7BA1\u7406",
  "mcp.enable": "\u542F\u7528 MCP \u670D\u52A1\u5668 {name}",
  "mcp.disable": "\u7981\u7528 MCP \u670D\u52A1\u5668 {name}",
  "mcp.empty": "\u6CA1\u6709\u53D1\u73B0 MCP \u670D\u52A1\u5668\u3002\u5728 cordis.patch.yml \u4E2D\u63D2\u5165 dsh-mcp-client \u6761\u76EE\u5373\u53EF\u63A5\u5165\u3002",
  "mcp.footnote": "MCP \u5F00\u5173\u901A\u8FC7 {path} \u4E2D\u7684 disabled \u8986\u76D6\u884C\u5B9E\u73B0\uFF0C\u7531\u5B98\u65B9\u8865\u4E01\u76D1\u89C6\u5668\u70ED\u751F\u6548",
  "writeback.title": "\u7ECF\u9A8C\u56DE\u5199",
  "writeback.hint": "\u5BF9\u8BDD\u7A7A\u95F2\u540E\u81EA\u52A8\u6D3E\u4E00\u6B21\u6027\u5B50 agent\uFF0C\u628A\u672C\u4F1A\u8BDD\u4E2D skills \u4E0E MCP \u7684\u4F7F\u7528\u7ECF\u9A8C\u5199\u56DE\u5BF9\u5E94 SKILL.md \u4E0E MCP \u7ECF\u9A8C\u6587\u4EF6\uFF08\u53BB\u91CD\u540E\u843D\u76D8\uFF09",
  "writeback.on": "\u5DF2\u542F\u7528",
  "writeback.off": "\u5DF2\u505C\u7528",
  "writeback.none": "\u5C1A\u672A\u8FD0\u884C",
  "writeback.action.updated": "\u5DF2\u66F4\u65B0\u7ECF\u9A8C",
  "writeback.action.skipped": "\u65E0\u65B0\u589E\u7ECF\u9A8C",
  "writeback.action.failed": "\u4E0A\u6B21\u5931\u8D25",
  "writeback.counts": "{runs} \u6B21\u8FD0\u884C / {failures} \u6B21\u5931\u8D25"
};
var en = {
  "sidebar.entry": "Skills & MCP",
  "panel.close": "Close",
  "header.eyebrow": "Capability workbench",
  "header.title": "Skills & MCP",
  "header.subtitle": "Manage mounted skills and MCP servers in one place: disabling removes them from the model catalog immediately, and they can be restored any time",
  "actions.refresh": "Refresh",
  "actions.retry": "Retry",
  "state.loading": "Loading capability list\u2026",
  "state.unavailable": "Skills & MCP service unavailable",
  "row.applying": "Applying\u2026",
  "skills.title": "Skills",
  "skills.hint": "{count} mounted skills; a disabled skill is invisible to the model and cannot be invoked",
  "skills.source": "Discovery source",
  "skills.noDescription": "(no description)",
  "skills.enable": "Enable skill {name}",
  "skills.disable": "Disable skill {name}",
  "skills.empty": "No skills discovered. Drop SKILL.md directories into ~/.dsh/skills/ or the project .dsh/skills/.",
  "mcp.title": "MCP servers",
  "mcp.hint": "Each server is one connection instance; disabling disconnects it and unregisters its tools",
  "mcp.entryId": "Loader entry",
  "mcp.unmanaged": "This entry has no usable id, so the panel cannot disable it (check cordis.patch.yml)",
  "mcp.unmanagedShort": "unmanaged",
  "mcp.enable": "Enable MCP server {name}",
  "mcp.disable": "Disable MCP server {name}",
  "mcp.empty": "No MCP servers discovered. Insert dsh-mcp-client entries into cordis.patch.yml to connect one.",
  "mcp.footnote": "MCP toggles are `disabled` override rows in {path}, hot-applied by the official patch watcher",
  "writeback.title": "Experience writeback",
  "writeback.hint": "After the conversation goes idle, a one-shot subagent reviews skill and MCP usage in this session and writes new experience back into the matching SKILL.md and the MCP experience file (deduplicated by the host)",
  "writeback.on": "Enabled",
  "writeback.off": "Disabled",
  "writeback.none": "Not run yet",
  "writeback.action.updated": "Experience updated",
  "writeback.action.skipped": "Nothing new",
  "writeback.action.failed": "Last run failed",
  "writeback.counts": "{runs} runs / {failures} failures"
};

// src/client/styles.ts
var STYLE_ID = "dsh-skillspanel-styles";
var CSS_TEXT = String.raw`
.dsh-skillspanel-shell,.dsh-skillspanel-shell *{box-sizing:border-box}
.dsh-skillspanel-shell{width:100%;height:100%;min-height:0;overflow:auto;overscroll-behavior:contain;padding:28px clamp(20px,3vw,48px) calc(var(--dsh-composer-height,152px) + 36px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family,system-ui);scrollbar-gutter:stable}
.dsh-skillspanel-header{display:flex;align-items:flex-start;justify-content:space-between;gap:24px;max-width:1200px;margin:0 auto 18px}
.dsh-skillspanel-heading{display:flex;min-width:0;align-items:flex-start;gap:14px}.dsh-skillspanel-heading h1{margin:1px 0 3px;font-size:25px;line-height:31px;letter-spacing:-.025em}.dsh-skillspanel-heading p{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
.dsh-skillspanel-logo{display:inline-flex;width:44px;height:44px;flex:none;align-items:center;justify-content:center;border:1px solid color-mix(in srgb,var(--dsw-alias-state-business-primary) 25%,var(--dsw-alias-border-l2));border-radius:14px;background:color-mix(in srgb,var(--dsw-alias-state-business-tertiary) 76%,var(--dsw-alias-bg-base));box-shadow:var(--dsw-shadow-lv1);color:var(--dsw-alias-state-business-primary)}
.dsh-skillspanel-kicker{display:block;color:var(--dsw-alias-state-business-primary);font-size:10px;font-weight:700;line-height:15px;letter-spacing:.075em;text-transform:uppercase}
.dsh-skillspanel-header-actions{display:flex;flex:none;align-items:center;gap:8px}
.dsh-skillspanel-button{display:inline-flex;min-height:34px;align-items:center;justify-content:center;gap:7px;padding:6px 13px;border:1px solid transparent;border-radius:9px;font:600 12px/18px var(--dsw-font-family,system-ui);white-space:nowrap;cursor:pointer;transition:background var(--ds-transition-duration-fast,120ms),border-color var(--ds-transition-duration-fast,120ms),color var(--ds-transition-duration-fast,120ms)}.dsh-skillspanel-button svg{width:14px;height:14px}.dsh-skillspanel-button:disabled{cursor:not-allowed;opacity:.45}
.dsh-skillspanel-button--primary{border-color:var(--dsw-alias-button-info-fill);background:var(--dsw-alias-button-info-fill);color:var(--dsw-alias-label-primary-foreground)}.dsh-skillspanel-button--primary:hover:not(:disabled){border-color:var(--dsw-alias-button-info-hover);background:var(--dsw-alias-button-info-hover)}
.dsh-skillspanel-button--ghost{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary)}.dsh-skillspanel-button--ghost:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 38%,var(--dsw-alias-border-l2));background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-state-business-primary)}
.dsh-skillspanel-section{max-width:1200px;margin:0 auto 20px}
.dsh-skillspanel-section-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:10px;padding:0 2px}.dsh-skillspanel-section-heading h2{margin:0;font-size:14px;line-height:20px}.dsh-skillspanel-section-heading p{margin:2px 0 0;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:17px}
.dsh-skillspanel-count{flex:none;padding:2px 9px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;color:var(--dsw-alias-label-tertiary);font:600 10px/16px var(--dsw-font-family,system-ui);font-variant-numeric:tabular-nums}
.dsh-skillspanel-list{margin:0;padding:0;overflow:hidden;border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-bg-layer-1);box-shadow:var(--dsw-shadow-lv1);list-style:none}
.dsh-skillspanel-row{display:flex;align-items:center;gap:14px;padding:11px 14px;border-bottom:1px solid var(--dsw-alias-border-l2)}
.dsh-skillspanel-row:last-child{border-bottom:0}
.dsh-skillspanel-row:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dsh-skillspanel-row.is-off{opacity:.62}
.dsh-skillspanel-row.is-pending{pointer-events:none;opacity:.75}
.dsh-skillspanel-row-main{display:flex;min-width:0;flex:1;flex-direction:column;gap:3px}
.dsh-skillspanel-row-title{display:flex;min-width:0;align-items:center;gap:8px}
.dsh-skillspanel-row-title code{overflow:hidden;color:var(--dsw-alias-label-primary);font:600 12.5px/18px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;text-overflow:ellipsis;white-space:nowrap}
.dsh-skillspanel-row-desc{overflow:hidden;margin:0;color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:17px;text-overflow:ellipsis;white-space:nowrap}
.dsh-skillspanel-badge{flex:none;padding:1px 7px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-tertiary);font:500 9.5px/15px var(--dsw-font-family,system-ui)}
.dsh-skillspanel-badge.is-warn{border-color:color-mix(in srgb,var(--dsw-alias-state-warning-primary,var(--dsw-alias-state-error-primary)) 40%,var(--dsw-alias-border-l2));color:var(--dsw-alias-state-warning-primary,var(--dsw-alias-state-error-primary))}
.dsh-skillspanel-switch{position:relative;flex:none;width:36px;height:20px;padding:0;border:0;border-radius:999px;background:var(--dsw-alias-button-info-fill);cursor:pointer;transition:background var(--ds-transition-duration-fast,120ms)}
.dsh-skillspanel-switch[aria-checked='false']{background:var(--dsw-alias-border-l2)}
.dsh-skillspanel-switch.is-pending{opacity:.55;cursor:wait}
.dsh-skillspanel-switch-knob{position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-label-primary-foreground,#fff);box-shadow:0 1px 2px rgba(0,0,0,.25);transition:transform var(--ds-transition-duration-fast,120ms)}
.dsh-skillspanel-switch[aria-checked='false'] .dsh-skillspanel-switch-knob{transform:translateX(0)}
.dsh-skillspanel-switch[aria-checked='true'] .dsh-skillspanel-switch-knob{transform:translateX(16px)}
.dsh-skillspanel-switch:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px}
.dsh-skillspanel-empty{display:flex;min-height:90px;align-items:center;justify-content:center;padding:20px;border:1px dashed var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:18px;text-align:center}
.dsh-skillspanel-footnote{margin:8px 2px 0;color:var(--dsw-alias-label-tertiary);font-size:10.5px;line-height:16px}
.dsh-skillspanel-centered{display:flex;min-height:420px;flex-direction:column;align-items:center;justify-content:center;gap:9px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:12px}
.dsh-skillspanel-centered h2{margin:3px 0 0;color:var(--dsw-alias-label-primary);font-size:15px}.dsh-skillspanel-centered p{max-width:480px;margin:0 0 8px;color:var(--dsw-alias-label-secondary)}
.dsh-skillspanel-loader,.dsh-skillspanel-error-icon{display:inline-flex;width:46px;height:46px;align-items:center;justify-content:center;border-radius:14px;background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-state-business-primary);font-weight:700}
.dsh-skillspanel-loader svg{animation:dsh-skillspanel-spin 1.6s linear infinite}.dsh-skillspanel-error-icon{background:var(--dsw-alias-state-error-secondary);color:var(--dsw-alias-state-error-primary)}
.dsh-skillspanel-count.is-off{border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-tertiary);background:var(--dsw-alias-interactive-bg-hover)}
.dsh-skillspanel-writeback{overflow:hidden;border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-bg-layer-1);box-shadow:var(--dsw-shadow-lv1)}
.dsh-skillspanel-writeback-meta{display:flex;flex-wrap:wrap;align-items:center;gap:8px 20px;padding:10px 14px;border-bottom:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:17px;font-variant-numeric:tabular-nums}
.dsh-skillspanel-writeback-summary{margin:0;padding:9px 14px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:17px}
.dsh-skillspanel-inline-error{display:flex;max-width:1200px;align-items:center;gap:8px;margin:0 auto 14px;padding:9px 11px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 32%,var(--dsw-alias-border-l2));border-radius:9px;background:var(--dsw-alias-state-error-secondary);color:var(--dsw-alias-state-error-primary);font-size:11px;line-height:17px}
.dsh-skillspanel-sidebar-entry{display:flex;width:100%;height:32px;align-items:center;gap:9px;padding:0 12px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:400 13px/normal var(--dsw-font-family,system-ui);cursor:pointer;text-align:left}
.dsh-skillspanel-sidebar-entry:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dsh-skillspanel-sidebar-entry[data-active='true']{background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-state-business-primary)}
.dsh-skillspanel-sidebar-entry-icon{display:inline-flex;flex:none;align-items:center;justify-content:center}
.dsh-skillspanel-sidebar-entry-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-skillspanel-sidebar-panel-host{position:absolute;inset:0;z-index:40;overflow:hidden;background:var(--dsw-alias-bg-base)}
.dsh-skillspanel-sidebar-panel{position:relative;width:100%;height:100%;min-height:0;overflow:auto;background:var(--dsw-alias-bg-base)}
.dsh-skillspanel-sidebar-panel-close{position:absolute;z-index:50;top:14px;right:18px;display:inline-flex;width:30px;height:30px;align-items:center;justify-content:center;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);cursor:pointer;box-shadow:var(--dsw-shadow-lv1)}
.dsh-skillspanel-sidebar-panel-close:hover{border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 38%,var(--dsw-alias-border-l2));color:var(--dsw-alias-state-business-primary)}
.dsh-skillspanel-shell button:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px}
@keyframes dsh-skillspanel-spin{to{transform:rotate(360deg)}}
`;
function installStyles() {
  if (document.getElementById(STYLE_ID) !== null) return () => {
  };
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = CSS_TEXT;
  document.head.appendChild(style);
  return () => {
    style.remove();
  };
}

// src/client/index.ts
var name = "dsh-skills-panel-client";
var inject = ["locale", "remote", "sessions"];
function apply(ctx) {
  ctx.effect(() => installStyles(), "dsh-skills-panel: styles");
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), "dsh-skills-panel: locale");
  const t = ctx.locale.bind(NS);
  const subscribeLocale = typeof ctx.locale.subscribe === "function" ? (listener) => ctx.locale.subscribe(listener) : void 0;
  const controller = new SkillsMcpController();
  const createRuntime = () => createPanelRuntime(ctx);
  ctx.effect(
    () => mountPanelSidebarEntry(controller, t, subscribeLocale),
    "dsh-skills-panel: sidebar entry"
  );
  ctx.effect(
    () => mountPanel(controller, t, createRuntime),
    "dsh-skills-panel: sidebar panel"
  );
}
return module.exports; } });
//# sourceMappingURL=client.js.map
