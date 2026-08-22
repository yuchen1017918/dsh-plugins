window.__ModuleLoader__.load({ id: "@dsh-external/dsh-cost-panel", factory: (require) => {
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
var CostPanelController = class {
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
var import_react = require("react");
var import_client = require("react-dom/client");

// src/client/peak-budget.ts
var STORAGE_KEY = "dsh-cost-panel:peak-budget:v1";
var FALLBACK_PEAK_WINDOWS = [
  { start: 1, end: 4 },
  { start: 6, end: 10 }
];
var DEFAULT_EXCHANGE_RATE = 7.2;
function parseSnapshot(raw) {
  if (raw === null || raw === "") return { enabled: true, records: {} };
  try {
    const parsed = JSON.parse(raw);
    const enabled = parsed.enabled !== false;
    const records = {};
    const rawRecords = parsed.records;
    if (rawRecords !== null && typeof rawRecords === "object") {
      for (const [id, value] of Object.entries(rawRecords)) {
        if (value === null || typeof value !== "object") continue;
        const record = value;
        const amount = Number(record.amount);
        const usdBaseline = Number(record.usdBaseline);
        const setAt = Number(record.setAt);
        if (!Number.isFinite(amount) || amount <= 0) continue;
        if (!Number.isFinite(usdBaseline) || usdBaseline < 0) continue;
        records[id] = { amount, usdBaseline, setAt: Number.isFinite(setAt) ? setAt : Date.now() };
      }
    }
    return { enabled, records };
  } catch {
    return { enabled: true, records: {} };
  }
}
function memoryStorage() {
  const map = /* @__PURE__ */ new Map();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    }
  };
}
function windowStorage() {
  if (typeof window === "undefined") return memoryStorage();
  try {
    const storage = window.localStorage;
    if (storage === null || storage === void 0) return memoryStorage();
    return {
      getItem: (key) => storage.getItem(key),
      setItem: (key, value) => {
        storage.setItem(key, value);
      },
      removeItem: (key) => {
        storage.removeItem(key);
      }
    };
  } catch {
    return memoryStorage();
  }
}
var PeakBudgetStore = class {
  constructor(storage = windowStorage()) {
    this.storage = storage;
    this.snapshot = parseSnapshot(storage.getItem(STORAGE_KEY));
  }
  snapshot;
  listeners = /* @__PURE__ */ new Set();
  getSnapshot = () => this.snapshot;
  subscribe = (listener) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  setEnabled(enabled) {
    if (this.snapshot.enabled === enabled) return;
    this.commit({ ...this.snapshot, enabled });
  }
  budgetFor(sessionId) {
    return this.snapshot.records[sessionId];
  }
  setBudget(sessionId, amount, usdBaseline) {
    if (!Number.isFinite(amount) || amount <= 0) return;
    const record = {
      amount,
      usdBaseline: Math.max(0, Number.isFinite(usdBaseline) ? usdBaseline : 0),
      setAt: Date.now()
    };
    this.commit({ ...this.snapshot, records: { ...this.snapshot.records, [sessionId]: record } });
  }
  clearBudget(sessionId) {
    if (this.snapshot.records[sessionId] === void 0) return;
    const records = { ...this.snapshot.records };
    delete records[sessionId];
    this.commit({ ...this.snapshot, records });
  }
  commit(next) {
    this.snapshot = next;
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
    }
    for (const listener of [...this.listeners]) listener();
  }
};
function isPeakNowUTC(atMs, windows) {
  if (!Array.isArray(windows) || windows.length === 0) return false;
  const hour = new Date(atMs).getUTCHours();
  return windows.some((w) => {
    const start = Number(w?.start);
    const end = Number(w?.end);
    if (!Number.isFinite(start) || !Number.isFinite(end)) return false;
    if (start < end) return hour >= start && hour < end;
    return hour >= start || hour < end;
  });
}
var BEIJING_OFFSET_HOURS = 8;
function twoDigitHour(hour) {
  const normalized = (hour % 24 + 24) % 24;
  return `${String(normalized).padStart(2, "0")}:00`;
}
function beijingWindowLabel(windows) {
  if (!Array.isArray(windows) || windows.length === 0) return "";
  const parts = windows.map((w) => {
    const start = Number(w?.start);
    const end = Number(w?.end);
    if (!Number.isFinite(start) || !Number.isFinite(end)) return "";
    return `${twoDigitHour(start + BEIJING_OFFSET_HOURS)}\u2013${twoDigitHour(end + BEIJING_OFFSET_HOURS)}`;
  }).filter((part) => part !== "");
  return parts.join("\u3001");
}
function toDisplay(usd, exchangeRate) {
  const rate = Number(exchangeRate);
  const effective = Number.isFinite(rate) && rate > 0 ? rate : DEFAULT_EXCHANGE_RATE;
  return Math.max(0, Number(usd) || 0) * effective;
}
function spentDisplay(record, currentUsd, exchangeRate) {
  const current = Number.isFinite(currentUsd) && currentUsd > 0 ? currentUsd : 0;
  return toDisplay(Math.max(0, current - record.usdBaseline), exchangeRate);
}
function formatDisplay(amount, symbol, decimals) {
  const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  const d = Number.isFinite(decimals) ? Math.max(0, Math.min(6, Math.floor(decimals))) : 2;
  return `${symbol}${safe.toFixed(d)}`;
}
function parseBudgetAmount(raw) {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const amount = Number(trimmed);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return amount;
}

// src/client/CostView.tsx
var import_jsx_runtime = require("react/jsx-runtime");
var fmtTokens = (n) => {
  if (!Number.isFinite(n)) return "\u2014";
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return String(Math.round(n));
};
var fmtDisplay = (state, n) => {
  if (!Number.isFinite(n)) return "\u2014";
  const symbol = state?.config?.symbol ?? "\xA5";
  const decimals = state?.config?.decimals ?? 2;
  return formatDisplay(n, symbol, decimals);
};
var fmtCost = (state, usd) => {
  if (!Number.isFinite(usd)) return "\u2014";
  return fmtDisplay(state, toDisplay(usd, state?.config?.exchangeRate));
};
function isPeakNow(state) {
  const { peakEnabled, peakWindows } = state.config ?? {};
  if (peakEnabled !== true || !Array.isArray(peakWindows) || peakWindows.length === 0) return false;
  const now = state.meta?.now ?? Date.now();
  const hour = new Date(now).getUTCHours();
  return peakWindows.some((w) => {
    if (typeof w?.start !== "number" || typeof w?.end !== "number") return false;
    if (w.start <= w.end) return hour >= w.start && hour < w.end;
    return hour >= w.start || hour < w.end;
  });
}
function sumTokens(day) {
  if (day === void 0) return 0;
  return (day.input ?? 0) + (day.output ?? 0) + (day.cacheRead ?? 0) + (day.cacheWrite ?? 0) + (day.reasoning ?? 0);
}
function MetricCard({ t, label, value, hint, attention, error }) {
  const cls = ["dsh-costpanel-stat"];
  if (attention === true) cls.push("is-attention");
  if (error === true) cls.push("is-error");
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: cls.join(" "), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: label }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: value }),
    hint !== void 0 && hint !== "" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { title: hint, children: hint }) : null
  ] });
}
function CostView({
  t,
  useCostState,
  sessionId,
  refresh,
  refreshBalance,
  usePeakState,
  setPeakEnabled,
  clearBudget
}) {
  const snapshot = useCostState((s) => s);
  const state = snapshot.state;
  const session = state?.today?.sessions?.find((s) => s.id === sessionId);
  const peak = usePeakState((s) => s);
  const budget = peak.records[sessionId];
  const rate = state?.config?.exchangeRate;
  const sessionCostUsd = session?.cost ?? 0;
  const budgetSpent = budget === void 0 ? 0 : spentDisplay(budget, sessionCostUsd, rate);
  const budgetLeft = budget === void 0 ? 0 : Math.max(0, budget.amount - budgetSpent);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-costpanel-shell", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { className: "dsh-costpanel-header", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-costpanel-heading", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-costpanel-logo", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { viewBox: "0 0 16 16", width: "22", height: "22", fill: "none", stroke: "currentColor", strokeWidth: "1.3", strokeLinecap: "round", "aria-hidden": "true", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "8", cy: "8", r: "5.5" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8 5.5v5M5.9 7.2c.3-1 1.2-1.7 2.1-1.7s1.9.7 2.2 1.7c.3 1-.3 1.9-1.3 2.1-.9.2-1.8.1-2.7.2" })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-costpanel-kicker", children: t("header.eyebrow") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: t("header.title") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("header.subtitle") })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-costpanel-header-actions", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "dsh-costpanel-button dsh-costpanel-button--ghost", onClick: () => {
        void refresh();
      }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { viewBox: "0 0 16 16", width: "13", height: "13", fill: "none", stroke: "currentColor", strokeWidth: "1.4", strokeLinecap: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v2.4h-2.4" }) }),
        t("actions.refresh")
      ] }) })
    ] }),
    snapshot.status === "loading" && state === null ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-costpanel-centered", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-costpanel-loader", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { viewBox: "0 0 16 16", width: "18", height: "18", fill: "none", stroke: "currentColor", strokeWidth: "1.4", strokeLinecap: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M13.5 8a5.5 5.5 0 1 1-1.6-3.9" }) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: t("state.loading") })
    ] }) : snapshot.status === "error" && state === null ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-costpanel-centered", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-costpanel-error-icon", children: "!" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: t("state.unavailable") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: snapshot.error }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "dsh-costpanel-button dsh-costpanel-button--primary", onClick: () => {
        void refresh();
      }, children: t("actions.retry") })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      snapshot.status === "error" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-costpanel-inline-error", children: snapshot.error }) : null,
      isPeakNow(state) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-costpanel-peak", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: t("peak.active") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("peak.hint") })
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "dsh-costpanel-stats", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          MetricCard,
          {
            t,
            label: t("stats.balance"),
            value: state.balance?.status === "ok" ? fmtDisplay(state, state.balance.totalBalance) : "\u2014",
            hint: state.balance?.status === "error" ? state.balance.message : state.balance?.status === "ok" ? t("stats.balanceHint") : t("stats.balanceOff"),
            attention: state.balance?.status === "error"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          MetricCard,
          {
            t,
            label: t("stats.session"),
            value: session !== void 0 ? fmtCost(state, session.cost) : "\u2014",
            hint: session !== void 0 ? t("stats.sessionHint", { tokens: fmtTokens(sumTokens(session)) }) : t("stats.noSessionData")
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          MetricCard,
          {
            t,
            label: t("stats.today"),
            value: fmtCost(state, state.today?.cost ?? 0),
            hint: t("stats.todayHint", { tokens: fmtTokens(sumTokens(state?.today)) })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          MetricCard,
          {
            t,
            label: t("stats.month"),
            value: fmtCost(state, state.month?.cost ?? 0),
            hint: t("stats.monthHint", { tokens: fmtTokens(sumTokens(state?.month)) })
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "dsh-costpanel-section", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-costpanel-section-heading", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: t("gate.title") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("gate.hint") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-costpanel-gate", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-costpanel-gate-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("gate.enable") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "button",
              {
                type: "button",
                role: "switch",
                "aria-checked": peak.enabled,
                className: "dsh-costpanel-switch",
                onClick: () => {
                  setPeakEnabled(!peak.enabled);
                },
                children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsh-costpanel-switch-thumb" })
              }
            )
          ] }),
          budget !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-costpanel-gate-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("gate.sessionBudget") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: formatDisplay(budget.amount, state?.config?.symbol ?? "\xA5", state?.config?.decimals) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: t("gate.spentOf", {
              spent: formatDisplay(budgetSpent, state?.config?.symbol ?? "\xA5", state?.config?.decimals),
              remaining: formatDisplay(budgetLeft, state?.config?.symbol ?? "\xA5", state?.config?.decimals)
            }) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "button",
              {
                type: "button",
                className: "dsh-costpanel-button dsh-costpanel-button--ghost",
                onClick: () => {
                  clearBudget(sessionId);
                },
                children: t("gate.clearBudget")
              }
            )
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-costpanel-gate-row", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("gate.noBudget") }) })
        ] })
      ] }),
      state.balance?.status === "ok" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "dsh-costpanel-balance-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("balance.granted") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: fmtDisplay(state, state.balance.grantedBalance) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("balance.toppedUp") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: fmtDisplay(state, state.balance.toppedUpBalance) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("balance.currency") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: state.balance.currency })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "button",
          {
            type: "button",
            className: "dsh-costpanel-button dsh-costpanel-button--ghost",
            onClick: () => {
              void refreshBalance();
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { viewBox: "0 0 16 16", width: "13", height: "13", fill: "none", stroke: "currentColor", strokeWidth: "1.4", strokeLinecap: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v2.4h-2.4" }) }),
              t("balance.refresh")
            ]
          }
        )
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "dsh-costpanel-section", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-costpanel-section-heading", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: t("table.title") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("table.hint") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-costpanel-table-wrap", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", { className: "dsh-costpanel-table", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: t("table.period") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: t("table.input") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: t("table.cache") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: t("table.output") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: t("table.reasoning") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: t("table.calls") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: t("table.cost") })
          ] }) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: ["today", "month", "total"].map((period) => {
            const day = state[period];
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { scope: "row", children: t(`table.${period}`) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtTokens(day?.input ?? 0) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtTokens((day?.cacheRead ?? 0) + (day?.cacheWrite ?? 0)) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtTokens(day?.output ?? 0) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: fmtTokens(day?.reasoning ?? 0) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: day?.calls ?? 0 }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { className: "dsh-costpanel-table-cost", children: fmtCost(state, day?.cost ?? 0) })
            ] }, period);
          }) })
        ] }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "dsh-costpanel-section", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-costpanel-section-heading", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: t("history.title") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("history.hint") })
        ] }),
        state.history !== void 0 && state.history.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-costpanel-history", children: state.history.slice(-14).reverse().map((day) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-costpanel-history-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("time", { children: day.date }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("history.tokens", { tokens: fmtTokens(sumTokens(day)) }) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("history.calls", { calls: day.calls ?? 0 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: fmtCost(state, day.cost) })
        ] }, day.date)) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsh-costpanel-empty", children: t("history.empty") })
      ] }),
      session !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "dsh-costpanel-section", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-costpanel-section-heading", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: t("session.title") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("session.hint") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsh-costpanel-session", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("session.cost") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: fmtCost(state, session.cost) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("session.tokens") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: fmtTokens(sumTokens(session)) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("session.calls") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: session.calls ?? 0 })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("session.cacheRate") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: (session.cacheRead ?? 0) + (session.cacheWrite ?? 0) > 0 ? `${Math.round((session.cacheRead ?? 0) / Math.max(1, (session.input ?? 0) + (session.cacheRead ?? 0)) * 100)}%` : "\u2014" })
          ] })
        ] })
      ] }) : null
    ] })
  ] });
}

// src/client/sidebar-panel.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
var CONVERSATION_COLUMN_SELECTOR = '[data-pane="conversation"], [class*="centerCol"]';
var ACTIVE_ATTR = "data-dsh-cost-panel-active";
var TASKBOARD_ACTIVE_ATTR = "data-dsh-taskboard-active";
var SSH_ACTIVE_ATTR = "data-dsh-ssh-active";
var MNEMON_ACTIVE_ATTR = "data-dsh-mnemon-active";
var AUTOMATION_ACTIVE_ATTR = "data-dsh-automation-active";
var ACTIVATE_EVENT = "dsh-panel-activate";
var SIDEBAR_CONTEXT_SELECTOR = '[class*="sessionRow"], [class*="projectRow"], [class*="searchResultRow"], [class*="searchResultWorkspace"], [class*="newSession"]';
function PanelCloseButton({ t, onClose }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    "button",
    {
      type: "button",
      className: "dsh-costpanel-sidebar-panel-close",
      "aria-label": t("panel.close"),
      title: t("panel.close"),
      onClick: onClose,
      children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("svg", { viewBox: "0 0 16 16", width: "14", height: "14", fill: "none", stroke: "currentColor", strokeWidth: "1.4", strokeLinecap: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M4 4l8 8M12 4l-8 8" }) })
    }
  );
}
function CostPanel({ t, runtime, sessionId, peakStore, onClose }) {
  const useCostState = (selector) => (0, import_react.useSyncExternalStore)(
    runtime.source.subscribe,
    () => selector(runtime.source.getSnapshot()),
    () => selector(runtime.source.getSnapshot())
  );
  const usePeakState = (selector) => (0, import_react.useSyncExternalStore)(
    peakStore.subscribe,
    () => selector(peakStore.getSnapshot()),
    () => selector(peakStore.getSnapshot())
  );
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "dsh-costpanel-sidebar-panel", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      CostView,
      {
        t,
        useCostState,
        sessionId,
        refresh: runtime.refresh,
        refreshBalance: runtime.refreshBalance,
        usePeakState,
        setPeakEnabled: (enabled) => {
          peakStore.setEnabled(enabled);
        },
        clearBudget: (id) => {
          peakStore.clearBudget(id);
        }
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(PanelCloseButton, { t, onClose })
  ] });
}
function conversationColumn() {
  return document.querySelector(CONVERSATION_COLUMN_SELECTOR) ?? void 0;
}
function mountCostPanel(controller, ctx, t, createRuntime, peakStore) {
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
    container.dataset.dshCostPanelView = "";
    container.className = "dsh-costpanel-sidebar-panel-host";
    column.append(container);
    root = (0, import_client.createRoot)(container);
    const runtime = createRuntime();
    const sessionId = ctx.sessions.current ?? "";
    void runtime.refresh();
    root.render(/* @__PURE__ */ (0, import_jsx_runtime2.jsx)(CostPanel, { t, runtime, sessionId, peakStore, onClose: () => {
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
    suppressCompatibilityClose = false;
    document.documentElement.removeAttribute(TASKBOARD_ACTIVE_ATTR);
    document.documentElement.removeAttribute(SSH_ACTIVE_ATTR);
    document.documentElement.removeAttribute(MNEMON_ACTIVE_ATTR);
    document.documentElement.removeAttribute(AUTOMATION_ACTIVE_ATTR);
    document.documentElement.setAttribute(ACTIVE_ATTR, "");
    document.dispatchEvent(new CustomEvent(ACTIVATE_EVENT, { detail: "cost-panel" }));
    ensure();
  };
  const onOtherPanelActivate = (event) => {
    if (suppressCompatibilityClose || !controller.getSnapshot().open) return;
    const detail = event.detail;
    if (detail === "taskboard" || detail === "ssh" || detail === "automation" || detail === "mnemon") controller.close();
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
var FAMILY_SELECTOR = "[data-dsh-taskboard-entry], [data-dsh-ssh-entry], [data-dsh-mnemon-entry], [data-dsh-automation-entry], [data-dsh-cost-panel-entry]";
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
function createCoinIcon() {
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
  const coin = document.createElementNS(ns, "circle");
  coin.setAttribute("cx", "8");
  coin.setAttribute("cy", "8");
  coin.setAttribute("r", "5.5");
  const tick = document.createElementNS(ns, "path");
  tick.setAttribute("d", "M8 5.5v5M5.9 7.2c.3-1 1.2-1.7 2.1-1.7s1.9.7 2.2 1.7c.3 1-.3 1.9-1.3 2.1-.9.2-1.8.1-2.7.2");
  icon.append(coin, tick);
  return icon;
}
function createEntry(controller, t) {
  const entry = document.createElement("button");
  entry.type = "button";
  entry.dataset.dshCostPanelEntry = "";
  entry.className = "dsh-costpanel-sidebar-entry";
  const icon = document.createElement("span");
  icon.className = "dsh-costpanel-sidebar-entry-icon";
  icon.append(createCoinIcon());
  const label = document.createElement("span");
  label.className = "dsh-costpanel-sidebar-entry-label";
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
function mountCostSidebarEntry(controller, t, subscribeLocale) {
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
    console.log("[dsh-cost-panel]", ...args);
  } catch {
  }
};
function createCostRuntime(ctx) {
  let snapshot = { status: "loading", error: null, state: null };
  const listeners = /* @__PURE__ */ new Set();
  let reloading = false;
  let retryTimer;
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
      const service = ctx.get("remote.costMeter");
      if (service === void 0 || service === null) {
        log("remote.costMeter service not registered yet");
        return void 0;
      }
      log("remote.costMeter service resolved");
      return service;
    } catch (error) {
      log('ctx.get("remote.costMeter") threw:', error);
      return void 0;
    }
  };
  const call = async (method) => {
    const costMeter = getRemote();
    if (costMeter === void 0) throw new Error("remote.costMeter unavailable (dsh-cost-meter host not loaded)");
    const result = await costMeter[method]();
    log(`${method} result:`, result);
    if (result === null || typeof result !== "object" || result.ok !== true) {
      throw new Error(result?.error?.message ?? `costMeter.${method} failed`);
    }
    return result.value ?? null;
  };
  const scheduleRetry = () => {
    if (retryTimer !== void 0) return;
    retryTimer = setTimeout(() => {
      retryTimer = void 0;
      void reload();
    }, 5e3);
  };
  const reload = async () => {
    if (reloading) return;
    reloading = true;
    const prev = snapshot;
    try {
      const state = await call("getState");
      if (state !== null) emit({ status: "ready", error: null, state });
      else emit({ status: "error", error: "getState returned no state", state: prev.state });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      log("reload failed:", message);
      emit({ status: "error", error: message, state: prev.state });
      scheduleRetry();
    } finally {
      reloading = false;
    }
  };
  const refreshBalance = async () => {
    try {
      const state = await call("refreshBalance");
      if (state !== null) emit({ status: "ready", error: null, state });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      log("refreshBalance failed:", message);
      emit({ status: "error", error: message, state: snapshot.state });
      scheduleRetry();
    }
  };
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
    refreshBalance
  };
}

// src/client/peak-dialog.tsx
var import_react2 = require("react");
var import_react3 = require("react");
var import_client2 = require("react-dom/client");
var import_jsx_runtime3 = require("react/jsx-runtime");
var isBudgetStage = (stage) => stage === "budget" || stage === "continue-budget";
var PeakDialogController = class {
  pending = null;
  listeners = /* @__PURE__ */ new Set();
  translate = ((key) => key);
  root;
  host;
  disposed = false;
  getSnapshot = () => this.pending?.info ?? null;
  subscribe = (listener) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  /** Whether a dialog is open, optionally for one session. */
  isOpen(sessionId) {
    if (this.pending === null) return false;
    if (sessionId === void 0) return true;
    return this.pending.info.sessionId === sessionId;
  }
  /** Bind the translator and install the lazy body-level host. Returns the disposer. */
  attach(t) {
    this.translate = t;
    this.disposed = false;
    return () => {
      this.disposed = true;
      this.pending = null;
      this.root?.unmount();
      this.root = void 0;
      this.host?.remove();
      this.host = void 0;
      this.emit();
    };
  }
  /** Open a decision dialog (peak / continue stages). */
  askDecision(info) {
    return this.open(info);
  }
  /** Open a budget-input dialog (budget / continue-budget stages). */
  askBudget(info) {
    return this.open(info);
  }
  /** Called by the view buttons. */
  resolve(result) {
    const request = this.pending;
    this.pending = null;
    this.emit();
    request?.resolve(result);
  }
  open(info) {
    if (this.disposed || this.pending !== null) {
      return Promise.reject(new Error("dsh-cost-panel: peak dialog busy or disposed"));
    }
    const promise = new Promise((resolve) => {
      this.pending = { info, resolve };
    });
    this.emit();
    this.ensureMounted();
    return promise;
  }
  ensureMounted() {
    if (this.disposed) return;
    if (this.host === void 0 || !this.host.isConnected) {
      this.host = document.createElement("div");
      this.host.dataset.dshCostPanelDialogHost = "";
      document.body.append(this.host);
      this.root = (0, import_client2.createRoot)(this.host);
    }
    const controller = this;
    const t = this.translate;
    this.root?.render(/* @__PURE__ */ (0, import_jsx_runtime3.jsx)(PeakDialogHost, { controller, t }));
  }
  emit() {
    for (const listener of [...this.listeners]) listener();
  }
};
function PeakDialogHost({ controller, t }) {
  const params = (0, import_react3.useSyncExternalStore)(controller.subscribe, controller.getSnapshot, controller.getSnapshot);
  if (params === null) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(PeakDialogView, { params, t, onResolve: (result) => {
    controller.resolve(result);
  } });
}
function PeakDialogView({ params, t, onResolve }) {
  const { stage, symbol, decimals } = params;
  const budgetStage = isBudgetStage(stage);
  const initialValue = params.prefill > 0 ? String(params.prefill) : "";
  const [value, setValue] = (0, import_react2.useState)(initialValue);
  const [invalid, setInvalid] = (0, import_react2.useState)(false);
  const inputRef = (0, import_react2.useRef)(null);
  const primaryRef = (0, import_react2.useRef)(null);
  (0, import_react2.useEffect)(() => {
    (budgetStage ? inputRef : primaryRef).current?.focus();
  }, [budgetStage, stage]);
  (0, import_react2.useEffect)(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onResolve(budgetStage ? null : "cancel");
      }
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [budgetStage, onResolve]);
  const submitBudget = () => {
    const amount = parseBudgetAmount(value);
    if (amount === null) {
      setInvalid(true);
      inputRef.current?.focus();
      return;
    }
    onResolve(amount);
  };
  const fmt = (amount) => formatDisplay(amount, symbol, decimals);
  let title;
  let body;
  if (stage === "peak") {
    title = t("dialog.peakTitle");
    body = t("dialog.peakBody", { peak: params.peakLabel });
  } else if (stage === "continue") {
    title = t("dialog.continueTitle");
    body = t("dialog.continueBody", { spent: fmt(params.spent), budget: fmt(params.budget) });
  } else if (stage === "budget") {
    title = t("dialog.budgetTitle");
    body = t("dialog.budgetBody", { symbol });
  } else {
    title = t("dialog.continueBudgetTitle");
    body = t("dialog.continueBudgetBody", { symbol });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "dsh-costpanel-modal", role: "dialog", "aria-modal": "true", "aria-label": title, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dsh-costpanel-modal-card", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { className: "dsh-costpanel-modal-title", children: title }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "dsh-costpanel-modal-body", children: body }),
    budgetStage ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      "input",
      {
        ref: inputRef,
        className: "dsh-costpanel-modal-input",
        type: "number",
        min: "0",
        step: "0.01",
        inputMode: "decimal",
        value,
        placeholder: `0.00`,
        "aria-invalid": invalid || void 0,
        onChange: (event) => {
          setValue(event.target.value);
          setInvalid(false);
        },
        onKeyDown: (event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            submitBudget();
          }
        }
      }
    ) : null,
    invalid ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "dsh-costpanel-modal-error", children: t("dialog.invalidAmount") }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "dsh-costpanel-modal-actions", children: budgetStage ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        "button",
        {
          type: "button",
          className: "dsh-costpanel-button dsh-costpanel-button--ghost",
          onClick: () => {
            onResolve(null);
          },
          children: t("dialog.budgetCancel")
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        "button",
        {
          ref: primaryRef,
          type: "button",
          className: "dsh-costpanel-button dsh-costpanel-button--primary",
          onClick: submitBudget,
          children: stage === "continue-budget" ? t("dialog.continueBudgetConfirm") : t("dialog.budgetConfirm")
        }
      )
    ] }) : stage === "peak" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        "button",
        {
          type: "button",
          className: "dsh-costpanel-button dsh-costpanel-button--ghost",
          onClick: () => {
            onResolve("cancel");
          },
          children: t("dialog.peakNo")
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        "button",
        {
          ref: primaryRef,
          type: "button",
          className: "dsh-costpanel-button dsh-costpanel-button--primary",
          onClick: () => {
            onResolve("proceed");
          },
          children: t("dialog.peakYes")
        }
      )
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        "button",
        {
          type: "button",
          className: "dsh-costpanel-button dsh-costpanel-button--ghost",
          onClick: () => {
            onResolve("cancel");
          },
          children: t("dialog.continueNo")
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        "button",
        {
          ref: primaryRef,
          type: "button",
          className: "dsh-costpanel-button dsh-costpanel-button--primary",
          onClick: () => {
            onResolve("proceed");
          },
          children: t("dialog.continueYes")
        }
      )
    ] }) })
  ] }) });
}

// src/client/peak-gate.ts
var PeakGateCanceled = class extends Error {
  constructor() {
    super("dsh-cost-panel: send canceled by the peak gate");
    this.name = "PeakGateCanceled";
  }
};
var COST_USAGE_KEY = "costUsage";
var MONITOR_INTERVAL_MS = 1500;
var CONFIG_TTL_MS = 6e4;
var FALLBACK_CONFIG = {
  rate: DEFAULT_EXCHANGE_RATE,
  symbol: "\xA5",
  decimals: 2,
  peakEnabled: true,
  windows: FALLBACK_PEAK_WINDOWS
};
var EPSILON = 1e-9;
function createPeakGate(options) {
  const engine = new PeakGateEngine(options);
  return { start: () => engine.start() };
}
var PeakGateEngine = class {
  ctx;
  store;
  dialog;
  log;
  timer;
  wrapped;
  originals;
  configCache;
  configInFlight;
  prompting = /* @__PURE__ */ new Set();
  disposed = false;
  constructor(options) {
    this.ctx = options.ctx;
    this.store = options.store;
    this.dialog = options.dialog;
    this.log = options.log ?? (() => {
    });
  }
  /** Install the wrapper + monitor. Returns the disposer restoring originals. */
  start() {
    this.poll();
    this.timer = setInterval(() => {
      this.poll();
    }, MONITOR_INTERVAL_MS);
    return () => {
      this.disposed = true;
      if (this.timer !== void 0) clearInterval(this.timer);
      this.timer = void 0;
      this.unwrap();
    };
  }
  poll() {
    if (this.disposed) return;
    this.wrapConversation();
    this.monitor();
  }
  // ── conversation wrapping ─────────────────────────────────────────────────
  wrapConversation() {
    const service = this.safeGet("conversation");
    if (service === void 0 || service === null) return;
    if (service === this.wrapped) return;
    this.unwrap();
    const originals = { send: service.send, sendSession: service.sendSession };
    const engine = this;
    service.send = async function(text) {
      await engine.gateSend(engine.sessionIdOf(this));
      return originals.send.call(this, text);
    };
    service.sendSession = async function(session, text, imageIds, mode) {
      const sessionId = typeof session?.sessionId === "string" && session.sessionId.length > 0 ? session.sessionId : engine.currentSession();
      await engine.gateSend(sessionId);
      return originals.sendSession.call(this, session, text, imageIds, mode);
    };
    this.wrapped = service;
    this.originals = originals;
    this.log("conversation service wrapped by the peak gate");
  }
  unwrap() {
    const service = this.wrapped;
    const originals = this.originals;
    this.wrapped = void 0;
    this.originals = void 0;
    if (service === void 0 || originals === void 0) return;
    if (service.send !== originals.send) {
      service.send = originals.send;
      service.sendSession = originals.sendSession;
    }
  }
  // ── gate flow ─────────────────────────────────────────────────────────────
  async gateSend(sessionId) {
    if (this.disposed || sessionId === "") return;
    if (!this.store.getSnapshot().enabled) return;
    if (!this.isDeepseek(sessionId)) return;
    if (this.prompting.has(sessionId)) throw new PeakGateCanceled();
    const config = await this.meterConfig();
    const budget = this.store.budgetFor(sessionId);
    const currentUsd = this.sessionCostUsd(sessionId);
    const spent = budget === void 0 ? 0 : spentDisplay(budget, currentUsd, config.rate);
    const overBudget = budget !== void 0 && spent >= budget.amount - EPSILON;
    const peak = config.peakEnabled && isPeakNowUTC(Date.now(), config.windows);
    if (overBudget) {
      if (!await this.continueFlow(sessionId, budget, spent, currentUsd, config, false)) {
        throw new PeakGateCanceled();
      }
      return;
    }
    if (peak && budget === void 0) {
      if (!await this.peakFlow(sessionId, currentUsd, config)) throw new PeakGateCanceled();
    }
  }
  /** Budget exhausted: ask to continue. 否 drops the budget (the monitor goes
   *  quiet; the next peak send asks again) and — only when this was detected
   *  mid-turn, never for a send-side gate — cancels the in-flight turn. */
  async continueFlow(sessionId, budget, spent, currentUsd, config, cancelRunning) {
    this.prompting.add(sessionId);
    try {
      const decision = await this.askDecisionSafe(this.params({
        stage: "continue",
        sessionId,
        budget: budget.amount,
        spent,
        config
      }));
      if (decision !== "proceed") {
        this.store.clearBudget(sessionId);
        if (cancelRunning) await this.cancelTurn(sessionId);
        return false;
      }
      const amount = await this.askBudgetSafe(this.params({
        stage: "continue-budget",
        sessionId,
        budget: budget.amount,
        spent,
        prefill: budget.amount,
        config
      }));
      if (amount === null) {
        this.store.clearBudget(sessionId);
        if (cancelRunning) await this.cancelTurn(sessionId);
        return false;
      }
      this.store.setBudget(sessionId, amount, this.sessionCostUsd(sessionId));
      return true;
    } finally {
      this.prompting.delete(sessionId);
    }
  }
  /** Peak time without a budget: ask to proceed, then require a budget. */
  async peakFlow(sessionId, currentUsd, config) {
    this.prompting.add(sessionId);
    try {
      const decision = await this.askDecisionSafe(this.params({
        stage: "peak",
        sessionId,
        budget: 0,
        spent: 0,
        config
      }));
      if (decision !== "proceed") return false;
      const amount = await this.askBudgetSafe(this.params({
        stage: "budget",
        sessionId,
        budget: 0,
        spent: 0,
        config
      }));
      if (amount === null) return false;
      this.store.setBudget(sessionId, amount, currentUsd);
      return true;
    } finally {
      this.prompting.delete(sessionId);
    }
  }
  /** Dialog failures (busy/disposed) resolve as cancel — never as a send error. */
  async askDecisionSafe(info) {
    try {
      return await this.dialog.askDecision(info);
    } catch (error) {
      this.log(`peak dialog unavailable, canceling: ${String(error)}`);
      return "cancel";
    }
  }
  async askBudgetSafe(info) {
    try {
      return await this.dialog.askBudget(info);
    } catch (error) {
      this.log(`peak dialog unavailable, canceling: ${String(error)}`);
      return null;
    }
  }
  params(base) {
    return {
      stage: base.stage,
      sessionId: base.sessionId,
      peakLabel: beijingWindowLabel(base.config.windows),
      budget: base.budget,
      spent: base.spent,
      symbol: base.config.symbol,
      decimals: base.config.decimals,
      prefill: base.prefill ?? 0
    };
  }
  // ── live budget monitor ───────────────────────────────────────────────────
  /** Tick check: running + budgeted + deepseek + over budget → continue flow. */
  monitor() {
    if (this.disposed) return;
    if (!this.store.getSnapshot().enabled) return;
    const sessionId = this.currentSession();
    if (sessionId === "" || this.prompting.has(sessionId)) return;
    const budget = this.store.budgetFor(sessionId);
    if (budget === void 0) return;
    if (!this.isDeepseek(sessionId)) return;
    if (!this.isRunning(sessionId)) return;
    const engine = this;
    void this.meterConfig().then((config) => {
      if (engine.disposed || engine.prompting.has(sessionId)) return;
      const currentUsd = engine.sessionCostUsd(sessionId);
      const spent = spentDisplay(budget, currentUsd, config.rate);
      if (spent < budget.amount - EPSILON) return;
      void engine.continueFlow(sessionId, budget, spent, currentUsd, config, true);
    }).catch(() => {
    });
  }
  // ── context / service reads ───────────────────────────────────────────────
  safeGet(name2) {
    if (typeof this.ctx.get !== "function") return void 0;
    try {
      return this.ctx.get(name2);
    } catch {
      return void 0;
    }
  }
  currentSession() {
    const current = this.ctx.sessions.current;
    return typeof current === "string" && current.length > 0 ? current : "";
  }
  /** The tracker rebinds this.ctx on `ctx.conversation.*` access; fall back to the open session. */
  sessionIdOf(thisArg) {
    const sessions = this.ctx.sessions;
    const bound = thisArg?.ctx;
    if (bound !== void 0 && typeof sessions.scopeOf === "function") {
      const scoped = sessions.scopeOf(bound);
      if (typeof scoped === "string" && scoped.length > 0) return scoped;
    }
    return this.currentSession();
  }
  isDeepseek(sessionId) {
    const directories = this.safeGet("modelDirectories");
    try {
      const current = directories?.directoryFor?.(sessionId)?.store?.getSnapshot()?.current;
      const model = typeof current?.model === "string" ? current.model : "";
      const provider = typeof current?.provider === "string" ? current.provider : "";
      if (model !== "" || provider !== "") return `${provider} ${model}`.toLowerCase().includes("deepseek");
    } catch {
    }
    return true;
  }
  sessionCostUsd(sessionId) {
    const binding = this.ctx.sessions.binding?.(sessionId);
    const face = binding?.session?.projections?.faceOf?.(COST_USAGE_KEY);
    if (face === void 0) return 0;
    const value = face.getSnapshot();
    if (value === null || typeof value !== "object") return 0;
    const cost = Number(value?.cost);
    return Number.isFinite(cost) && cost > 0 ? cost : 0;
  }
  isRunning(sessionId) {
    const binding = this.ctx.sessions.binding?.(sessionId);
    return binding?.session?.getSnapshot?.()?.running === true;
  }
  async cancelTurn(sessionId) {
    try {
      const scope = this.ctx.sessions.scope?.(sessionId);
      await scope?.conversation?.cancel();
      this.log(`in-flight turn canceled for session ${sessionId}`);
    } catch (error) {
      this.log(`cancel turn failed: ${String(error)}`);
    }
  }
  /** Meter config with TTL cache; official windows/rate fallback on failure. */
  meterConfig() {
    const cached = this.configCache;
    if (cached !== void 0 && Date.now() - cached.at < CONFIG_TTL_MS) {
      return Promise.resolve(cached.config);
    }
    if (this.configInFlight !== void 0) return this.configInFlight;
    this.configInFlight = (async () => {
      try {
        const remote = this.safeGet("remote.costMeter");
        if (remote === void 0 || typeof remote.getState !== "function") return FALLBACK_CONFIG;
        const result = await remote.getState();
        const config = result?.value?.config;
        const rate = Number(config?.exchangeRate);
        const decimals = Number(config?.decimals);
        const rawWindows = config?.peakWindows;
        const windows = Array.isArray(rawWindows) ? rawWindows.flatMap((w) => {
          const entry = w;
          if (entry === null || typeof entry !== "object") return [];
          const start = Number(entry?.start);
          const end = Number(entry?.end);
          return Number.isFinite(start) && Number.isFinite(end) ? [{ start, end }] : [];
        }) : [];
        const merged = {
          rate: Number.isFinite(rate) && rate > 0 ? rate : DEFAULT_EXCHANGE_RATE,
          symbol: typeof config?.symbol === "string" && config.symbol.length > 0 ? config.symbol : "\xA5",
          decimals: Number.isFinite(decimals) ? Math.max(0, Math.min(6, Math.floor(decimals))) : 2,
          peakEnabled: config?.peakEnabled !== false,
          windows: windows.length > 0 ? windows : FALLBACK_PEAK_WINDOWS
        };
        this.configCache = { at: Date.now(), config: merged };
        return merged;
      } catch (error) {
        this.log(`meter config unavailable, using fallback: ${String(error)}`);
        this.configCache = { at: Date.now(), config: FALLBACK_CONFIG };
        return FALLBACK_CONFIG;
      } finally {
        this.configInFlight = void 0;
      }
    })();
    return this.configInFlight;
  }
};

// src/client/locales.ts
var NS = "dsh-cost-panel";
var zh = {
  "sidebar.entry": "\u6210\u672C\u4E0E\u7528\u91CF",
  "panel.close": "\u5173\u95ED",
  "header.eyebrow": "API \u8BA1\u8D39\u5DE5\u4F5C\u53F0",
  "header.title": "\u6210\u672C\u4E0E\u7528\u91CF",
  "header.subtitle": "DeepSeek API \u4F59\u989D\u3001Token \u7528\u91CF\u4E0E\u8D39\u7528\u4F30\u7B97\uFF08\u6570\u636E\u6765\u81EA dsh-cost-meter \u8D26\u672C\uFF09",
  "actions.refresh": "\u5237\u65B0",
  "actions.retry": "\u91CD\u8BD5",
  "state.loading": "\u6B63\u5728\u52A0\u8F7D\u8D26\u672C\u6570\u636E\u2026",
  "state.unavailable": "\u6210\u672C\u670D\u52A1\u4E0D\u53EF\u7528",
  "peak.active": "\u5F53\u524D\u5904\u4E8E\u9AD8\u5CF0\u8BA1\u4EF7\u65F6\u6BB5",
  "peak.hint": "\u6B64\u671F\u95F4\u7684\u8C03\u7528\u6309\u9AD8\u5CF0\u4EF7\u683C\u8BA1\u8D39",
  "stats.balance": "\u8D26\u6237\u4F59\u989D",
  "stats.balanceHint": "\u5B98\u65B9\u5F00\u653E\u5E73\u53F0\u5B9E\u65F6\u4F59\u989D",
  "stats.balanceOff": "\u4F59\u989D\u67E5\u8BE2\u5DF2\u5173\u95ED\uFF08\u8BBE\u7F6E\u9875\u5F00\u542F\uFF09",
  "stats.session": "\u672C\u4F1A\u8BDD\u8D39\u7528",
  "stats.sessionHint": "\u672C\u4F1A\u8BDD\u7D2F\u8BA1 {tokens} tokens",
  "stats.noSessionData": "\u6682\u65E0\u672C\u4F1A\u8BDD\u8BB0\u5F55",
  "stats.today": "\u4ECA\u65E5\u8D39\u7528",
  "stats.todayHint": "\u4ECA\u65E5 {tokens} tokens",
  "stats.month": "\u672C\u6708\u8D39\u7528",
  "stats.monthHint": "\u672C\u6708 {tokens} tokens",
  "balance.granted": "\u8D60\u9001\u4F59\u989D",
  "balance.toppedUp": "\u5145\u503C\u4F59\u989D",
  "balance.currency": "\u5E01\u79CD",
  "balance.refresh": "\u67E5\u8BE2\u4F59\u989D",
  "table.title": "Token \u7528\u91CF\u660E\u7EC6",
  "table.hint": "\u8F93\u5165 / \u7F13\u5B58 / \u8F93\u51FA / \u63A8\u7406 Token \u4E0E\u8C03\u7528\u6B21\u6570\u3001\u8D39\u7528",
  "table.period": "\u5468\u671F",
  "table.input": "\u8F93\u5165",
  "table.cache": "\u7F13\u5B58",
  "table.output": "\u8F93\u51FA",
  "table.reasoning": "\u63A8\u7406",
  "table.calls": "\u8C03\u7528",
  "table.cost": "\u8D39\u7528",
  "table.today": "\u4ECA\u65E5",
  "table.month": "\u672C\u6708",
  "table.total": "\u7D2F\u8BA1",
  "history.title": "\u6BCF\u65E5\u5386\u53F2",
  "history.hint": "\u6700\u8FD1 14 \u5929\u7528\u91CF\u4E0E\u8D39\u7528",
  "history.tokens": "{tokens} tokens",
  "history.calls": "{calls} \u6B21\u8C03\u7528",
  "history.empty": "\u6682\u65E0\u5386\u53F2\u8BB0\u5F55\uFF0C\u804A\u4E24\u53E5\u4E4B\u540E\u518D\u6765\u770B\u770B\u3002",
  "session.title": "\u672C\u4F1A\u8BDD\u660E\u7EC6",
  "session.hint": "\u5F53\u524D\u4F1A\u8BDD\u7684\u7D2F\u8BA1\u7528\u91CF",
  "session.cost": "\u7D2F\u8BA1\u8D39\u7528",
  "session.tokens": "\u7D2F\u8BA1 tokens",
  "session.calls": "\u8C03\u7528\u6B21\u6570",
  "session.cacheRate": "\u7F13\u5B58\u547D\u4E2D\u7387",
  "gate.title": "\u5CF0\u65F6\u5BF9\u8BDD\u62E6\u622A",
  "gate.hint": "\u5CF0\u65F6\uFF08\u5317\u4EAC\u65F6\u95F4 09:00\u201312:00\u300114:00\u201318:00\uFF09\u53D1\u9001\u524D\u786E\u8BA4\uFF0C\u5E76\u4E3A\u672C\u4F1A\u8BDD\u8BBE\u7F6E\u9884\u7B97\u4E0A\u9650",
  "gate.enable": "\u5CF0\u65F6\u62E6\u622A\u5F00\u5173",
  "gate.sessionBudget": "\u672C\u4F1A\u8BDD\u9884\u7B97",
  "gate.spentOf": "\u5DF2\u7528 {spent} \xB7 \u5269\u4F59 {remaining}",
  "gate.noBudget": "\u672C\u4F1A\u8BDD\u5C1A\u672A\u8BBE\u7F6E\u9884\u7B97",
  "gate.clearBudget": "\u6E05\u9664\u9884\u7B97",
  "dialog.peakTitle": "\u662F\u5426\u5728\u5CF0\u65F6\u5BF9\u8BDD\uFF1F",
  "dialog.peakBody": "\u5F53\u524D\u4E3A DeepSeek \u9AD8\u5CF0\u8BA1\u4EF7\u65F6\u6BB5\uFF08\u5317\u4EAC\u65F6\u95F4 {peak}\uFF09\uFF0C\u4EF7\u683C\u662F\u7A7A\u95F2\u65F6\u6BB5\u7684\u4E24\u500D\u3002\u662F\u5426\u7EE7\u7EED\u5BF9\u8BDD\uFF1F",
  "dialog.peakNo": "\u5426",
  "dialog.peakYes": "\u662F\uFF0C\u7EE7\u7EED\u5BF9\u8BDD",
  "dialog.budgetTitle": "\u8F93\u5165\u5CF0\u65F6\u9884\u7B97",
  "dialog.budgetBody": "\u4E3A\u672C\u4F1A\u8BDD\u8BBE\u7F6E\u9884\u7B97\u4E0A\u9650\uFF08{symbol}\uFF09\u3002\u8FBE\u5230\u9884\u7B97\u540E\u4F1A\u81EA\u52A8\u63D0\u9192\u662F\u5426\u7EE7\u7EED\u3002",
  "dialog.budgetCancel": "\u53D6\u6D88",
  "dialog.budgetConfirm": "\u5F00\u59CB\u5BF9\u8BDD",
  "dialog.continueTitle": "\u662F\u5426\u7EE7\u7EED\u5BF9\u8BDD\uFF1F",
  "dialog.continueBody": "\u672C\u4F1A\u8BDD\u8D39\u7528\u5DF2\u8FBE\u9884\u7B97\uFF08\u5DF2\u7528 {spent} / \u9884\u7B97 {budget}\uFF09\u3002",
  "dialog.continueNo": "\u5426\uFF0C\u53D6\u6D88\u5BF9\u8BDD",
  "dialog.continueYes": "\u662F\uFF0C\u7EE7\u7EED\u5BF9\u8BDD",
  "dialog.continueBudgetTitle": "\u8F93\u5165\u65B0\u9884\u7B97",
  "dialog.continueBudgetBody": "\u4E3A\u672C\u4F1A\u8BDD\u8F93\u5165\u65B0\u7684\u9884\u7B97\u4E0A\u9650\uFF08{symbol}\uFF09\uFF0C\u7EE7\u7EED\u5F53\u524D\u5BF9\u8BDD\u3002",
  "dialog.continueBudgetConfirm": "\u7EE7\u7EED\u5BF9\u8BDD",
  "dialog.invalidAmount": "\u8BF7\u8F93\u5165\u5927\u4E8E 0 \u7684\u6570\u5B57"
};
var en = {
  "sidebar.entry": "Cost & usage",
  "panel.close": "Close",
  "header.eyebrow": "API billing workbench",
  "header.title": "Cost & usage",
  "header.subtitle": "DeepSeek API balance, token usage and cost estimates (ledger by dsh-cost-meter)",
  "actions.refresh": "Refresh",
  "actions.retry": "Retry",
  "state.loading": "Loading ledger data\u2026",
  "state.unavailable": "Cost service unavailable",
  "peak.active": "Peak pricing window is active",
  "peak.hint": "Calls during this window are billed at peak rates",
  "stats.balance": "Account balance",
  "stats.balanceHint": "Live official platform balance",
  "stats.balanceOff": "Balance query disabled (enable in Settings)",
  "stats.session": "This session",
  "stats.sessionHint": "{tokens} tokens in this session",
  "stats.noSessionData": "No data for this session yet",
  "stats.today": "Today",
  "stats.todayHint": "{tokens} tokens today",
  "stats.month": "This month",
  "stats.monthHint": "{tokens} tokens this month",
  "balance.granted": "Granted",
  "balance.toppedUp": "Topped up",
  "balance.currency": "Currency",
  "balance.refresh": "Query balance",
  "table.title": "Token usage detail",
  "table.hint": "Input / cache / output / reasoning tokens with calls and cost",
  "table.period": "Period",
  "table.input": "Input",
  "table.cache": "Cache",
  "table.output": "Output",
  "table.reasoning": "Reasoning",
  "table.calls": "Calls",
  "table.cost": "Cost",
  "table.today": "Today",
  "table.month": "Month",
  "table.total": "Total",
  "history.title": "Daily history",
  "history.hint": "Last 14 days of usage and cost",
  "history.tokens": "{tokens} tokens",
  "history.calls": "{calls} calls",
  "history.empty": "No history yet \u2014 start a conversation and come back.",
  "session.title": "This session",
  "session.hint": "Accumulated usage of the current conversation",
  "session.cost": "Total cost",
  "session.tokens": "Total tokens",
  "session.calls": "Calls",
  "session.cacheRate": "Cache hit rate",
  "gate.title": "Peak-time gate",
  "gate.hint": "Confirm before sending during peak hours (Beijing 09:00\u201312:00, 14:00\u201318:00) and set a per-session budget",
  "gate.enable": "Peak-time gate",
  "gate.sessionBudget": "Session budget",
  "gate.spentOf": "Spent {spent} \xB7 left {remaining}",
  "gate.noBudget": "No budget set for this session",
  "gate.clearBudget": "Clear budget",
  "dialog.peakTitle": "Chat during peak hours?",
  "dialog.peakBody": "DeepSeek peak pricing is active (Beijing {peak}); rates are double the off-peak price. Continue chatting?",
  "dialog.peakNo": "No",
  "dialog.peakYes": "Yes, continue",
  "dialog.budgetTitle": "Enter peak-time budget",
  "dialog.budgetBody": "Set a budget ceiling for this session ({symbol}). You will be prompted when it is reached.",
  "dialog.budgetCancel": "Cancel",
  "dialog.budgetConfirm": "Start chatting",
  "dialog.continueTitle": "Keep chatting?",
  "dialog.continueBody": "This session has reached its budget (spent {spent} / budget {budget}).",
  "dialog.continueNo": "No, cancel",
  "dialog.continueYes": "Yes, continue",
  "dialog.continueBudgetTitle": "Enter a new budget",
  "dialog.continueBudgetBody": "Set a new budget ceiling for this session ({symbol}) to continue.",
  "dialog.continueBudgetConfirm": "Continue",
  "dialog.invalidAmount": "Enter a number greater than 0"
};

// src/client/styles.ts
var STYLE_ID = "dsh-costpanel-styles";
var CSS_TEXT = String.raw`
.dsh-costpanel-shell,.dsh-costpanel-shell *{box-sizing:border-box}
.dsh-costpanel-shell{width:100%;height:100%;min-height:0;overflow:auto;overscroll-behavior:contain;padding:28px clamp(20px,3vw,48px) calc(var(--dsh-composer-height,152px) + 36px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family,system-ui);scrollbar-gutter:stable}
.dsh-costpanel-header{display:flex;align-items:flex-start;justify-content:space-between;gap:24px;max-width:1200px;margin:0 auto 18px}
.dsh-costpanel-heading{display:flex;min-width:0;align-items:flex-start;gap:14px}.dsh-costpanel-heading h1{margin:1px 0 3px;font-size:25px;line-height:31px;letter-spacing:-.025em}.dsh-costpanel-heading p{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
.dsh-costpanel-logo{display:inline-flex;width:44px;height:44px;flex:none;align-items:center;justify-content:center;border:1px solid color-mix(in srgb,var(--dsw-alias-state-business-primary) 25%,var(--dsw-alias-border-l2));border-radius:14px;background:color-mix(in srgb,var(--dsw-alias-state-business-tertiary) 76%,var(--dsw-alias-bg-base));box-shadow:var(--dsw-shadow-lv1);color:var(--dsw-alias-state-business-primary)}
.dsh-costpanel-kicker{display:block;color:var(--dsw-alias-state-business-primary);font-size:10px;font-weight:700;line-height:15px;letter-spacing:.075em;text-transform:uppercase}
.dsh-costpanel-header-actions{display:flex;flex:none;align-items:center;gap:8px}
.dsh-costpanel-button{display:inline-flex;min-height:34px;align-items:center;justify-content:center;gap:7px;padding:6px 13px;border:1px solid transparent;border-radius:9px;font:600 12px/18px var(--dsw-font-family,system-ui);white-space:nowrap;cursor:pointer;transition:background var(--ds-transition-duration-fast,120ms),border-color var(--ds-transition-duration-fast,120ms),color var(--ds-transition-duration-fast,120ms)}.dsh-costpanel-button svg{width:14px;height:14px}.dsh-costpanel-button:disabled{cursor:not-allowed;opacity:.45}
.dsh-costpanel-button--primary{border-color:var(--dsw-alias-button-info-fill);background:var(--dsw-alias-button-info-fill);color:var(--dsw-alias-label-primary-foreground)}.dsh-costpanel-button--primary:hover:not(:disabled){border-color:var(--dsw-alias-button-info-hover);background:var(--dsw-alias-button-info-hover)}
.dsh-costpanel-button--ghost{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary)}.dsh-costpanel-button--ghost:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 38%,var(--dsw-alias-border-l2));background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-state-business-primary)}
.dsh-costpanel-stats{display:grid;max-width:1200px;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:0 auto 18px}
.dsh-costpanel-stat{position:relative;display:flex;min-height:82px;overflow:hidden;flex-direction:column;justify-content:center;padding:12px 15px;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}
.dsh-costpanel-stat:before{position:absolute;top:0;bottom:0;left:0;width:3px;background:var(--dsw-alias-state-business-primary);content:''}
.dsh-costpanel-stat.is-attention:before{background:var(--dsw-alias-state-error-primary)}
.dsh-costpanel-stat.is-error:before{background:var(--dsw-alias-state-warning-primary,var(--dsw-alias-state-error-primary))}
.dsh-costpanel-stat>span{color:var(--dsw-alias-label-tertiary);font-size:10px;font-weight:600;line-height:16px;text-transform:uppercase;letter-spacing:.055em}
.dsh-costpanel-stat>strong{overflow:hidden;margin-top:2px;font-size:19px;line-height:25px;text-overflow:ellipsis;white-space:nowrap}
.dsh-costpanel-stat>small{overflow:hidden;margin-top:2px;color:var(--dsw-alias-label-secondary);font-size:10px;line-height:15px;text-overflow:ellipsis;white-space:nowrap}
.dsh-costpanel-balance-row{display:flex;max-width:1200px;align-items:center;gap:26px;margin:0 auto 18px;padding:10px 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-1)}
.dsh-costpanel-balance-row>div{display:flex;min-width:0;flex-direction:column;gap:2px}.dsh-costpanel-balance-row>div span{color:var(--dsw-alias-label-tertiary);font-size:10px;line-height:15px}.dsh-costpanel-balance-row>div strong{font-size:13px;line-height:19px}
.dsh-costpanel-balance-row .dsh-costpanel-button{margin-left:auto}
.dsh-costpanel-peak{display:flex;max-width:1200px;align-items:center;gap:10px;margin:0 auto 14px;padding:9px 12px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warning-primary,var(--dsw-alias-state-error-primary)) 35%,var(--dsw-alias-border-l2));border-radius:9px;background:var(--dsw-alias-state-error-secondary);color:var(--dsw-alias-state-error-primary);font-size:11px;line-height:17px}.dsh-costpanel-peak span{color:var(--dsw-alias-label-secondary)}
.dsh-costpanel-section{max-width:1200px;margin:0 auto 18px}
.dsh-costpanel-section-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:10px;padding:0 2px}.dsh-costpanel-section-heading h2{margin:0;font-size:14px;line-height:20px}.dsh-costpanel-section-heading p{margin:2px 0 0;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:17px}
.dsh-costpanel-table-wrap{overflow:hidden;border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-bg-layer-1);box-shadow:var(--dsw-shadow-lv1)}
.dsh-costpanel-table{width:100%;border-collapse:collapse;font-size:12px}
.dsh-costpanel-table th,.dsh-costpanel-table td{padding:10px 14px;border-bottom:1px solid var(--dsw-alias-border-l2);text-align:right}
.dsh-costpanel-table tr:last-child th,.dsh-costpanel-table tr:last-child td{border-bottom:0}
.dsh-costpanel-table thead th{color:var(--dsw-alias-label-tertiary);font-size:10px;font-weight:600;line-height:16px;text-transform:uppercase;letter-spacing:.045em}
.dsh-costpanel-table tbody th{color:var(--dsw-alias-label-secondary);font-weight:600;text-align:left}
.dsh-costpanel-table td{color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums}
.dsh-costpanel-table tbody tr:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dsh-costpanel-table-cost{color:var(--dsw-alias-state-business-primary)!important;font-weight:650}
.dsh-costpanel-history{display:flex;overflow:hidden;flex-direction:column;border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-bg-layer-1);box-shadow:var(--dsw-shadow-lv1)}
.dsh-costpanel-history-row{display:grid;grid-template-columns:2fr 1fr 1fr 1fr;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid var(--dsw-alias-border-l2);font-size:11px;line-height:17px}
.dsh-costpanel-history-row:last-child{border-bottom:0}
.dsh-costpanel-history-row time{color:var(--dsw-alias-label-secondary);font-weight:600}
.dsh-costpanel-history-row span{color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.dsh-costpanel-history-row strong{color:var(--dsw-alias-state-business-primary);text-align:right;font-variant-numeric:tabular-nums}
.dsh-costpanel-session{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.dsh-costpanel-session>div{display:flex;min-width:0;flex-direction:column;gap:3px;padding:12px 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}
.dsh-costpanel-session span{color:var(--dsw-alias-label-tertiary);font-size:10px;line-height:15px}
.dsh-costpanel-session strong{font-size:15px;line-height:21px}
.dsh-costpanel-empty{display:flex;min-height:90px;align-items:center;justify-content:center;padding:20px;border:1px dashed var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:18px;text-align:center}
.dsh-costpanel-centered{display:flex;min-height:420px;flex-direction:column;align-items:center;justify-content:center;gap:9px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:12px}
.dsh-costpanel-centered h2{margin:3px 0 0;color:var(--dsw-alias-label-primary);font-size:15px}.dsh-costpanel-centered p{max-width:480px;margin:0 0 8px;color:var(--dsw-alias-label-secondary)}
.dsh-costpanel-loader,.dsh-costpanel-error-icon{display:inline-flex;width:46px;height:46px;align-items:center;justify-content:center;border-radius:14px;background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-state-business-primary);font-weight:700}
.dsh-costpanel-loader svg{animation:dsh-costpanel-spin 1.6s linear infinite}.dsh-costpanel-error-icon{background:var(--dsw-alias-state-error-secondary);color:var(--dsw-alias-state-error-primary)}
.dsh-costpanel-inline-error{display:flex;max-width:1200px;align-items:center;gap:8px;margin:0 auto 14px;padding:9px 11px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 32%,var(--dsw-alias-border-l2));border-radius:9px;background:var(--dsw-alias-state-error-secondary);color:var(--dsw-alias-state-error-primary);font-size:11px;line-height:17px}
.dsh-costpanel-sidebar-entry{display:flex;width:100%;height:32px;align-items:center;gap:9px;padding:0 12px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:400 13px/normal var(--dsw-font-family,system-ui);cursor:pointer;text-align:left}
.dsh-costpanel-sidebar-entry:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dsh-costpanel-sidebar-entry[data-active='true']{background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-state-business-primary)}
.dsh-costpanel-sidebar-entry-icon{display:inline-flex;flex:none;align-items:center;justify-content:center}
.dsh-costpanel-sidebar-entry-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-costpanel-sidebar-panel-host{position:absolute;inset:0;z-index:40;overflow:hidden;background:var(--dsw-alias-bg-base)}
.dsh-costpanel-sidebar-panel{position:relative;width:100%;height:100%;min-height:0;overflow:auto;background:var(--dsw-alias-bg-base)}
.dsh-costpanel-sidebar-panel-close{position:absolute;z-index:50;top:14px;right:18px;display:inline-flex;width:30px;height:30px;align-items:center;justify-content:center;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);cursor:pointer;box-shadow:var(--dsw-shadow-lv1)}
.dsh-costpanel-sidebar-panel-close:hover{border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 38%,var(--dsw-alias-border-l2));color:var(--dsw-alias-state-business-primary)}
.dsh-costpanel-shell button:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px}
@keyframes dsh-costpanel-spin{to{transform:rotate(360deg)}}
.dsh-costpanel-modal{position:fixed;inset:0;z-index:9990;display:flex;align-items:center;justify-content:center;padding:24px;background:color-mix(in srgb,var(--dsw-alias-bg-base,var(--dsw-alias-bg-layer-1)) 72%,transparent);backdrop-filter:blur(3px)}
.dsh-costpanel-modal-card{width:100%;max-width:420px;padding:22px 24px;border:1px solid var(--dsw-alias-border-l2);border-radius:16px;background:var(--dsw-alias-bg-layer-1);box-shadow:var(--dsw-shadow-lv3,var(--dsw-shadow-lv1));color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family,system-ui)}
.dsh-costpanel-modal-title{margin:0 0 8px;font-size:16px;line-height:23px;letter-spacing:-.01em}
.dsh-costpanel-modal-body{margin:0 0 14px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:19px}
.dsh-costpanel-modal-input{width:100%;height:36px;padding:7px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:9px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:500 13px/20px var(--dsw-font-family,system-ui);outline:0}
.dsh-costpanel-modal-input:focus{border-color:var(--dsw-alias-state-business-primary);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-state-business-primary) 18%,transparent)}
.dsh-costpanel-modal-input[aria-invalid='true']{border-color:var(--dsw-alias-state-error-primary)}
.dsh-costpanel-modal-error{margin:8px 0 0;color:var(--dsw-alias-state-error-primary);font-size:11px;line-height:16px}
.dsh-costpanel-modal-actions{display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-top:16px}
.dsh-costpanel-gate{overflow:hidden;border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-bg-layer-1);box-shadow:var(--dsw-shadow-lv1)}
.dsh-costpanel-gate-row{display:flex;min-height:44px;align-items:center;gap:10px;padding:9px 14px;border-bottom:1px solid var(--dsw-alias-border-l2);font-size:12px;line-height:18px}
.dsh-costpanel-gate-row:last-child{border-bottom:0}
.dsh-costpanel-gate-row>span:first-child{color:var(--dsw-alias-label-secondary)}
.dsh-costpanel-gate-row strong{color:var(--dsw-alias-state-business-primary);font-variant-numeric:tabular-nums}
.dsh-costpanel-gate-row small{overflow:hidden;color:var(--dsw-alias-label-tertiary);font-size:10px;line-height:15px;text-overflow:ellipsis;white-space:nowrap}
.dsh-costpanel-gate-row .dsh-costpanel-button{margin-left:auto;min-height:28px;padding:4px 10px;font-size:11px;line-height:16px}
.dsh-costpanel-switch{position:relative;flex:none;width:34px;height:19px;margin-left:auto;padding:0;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-layer-3);cursor:pointer;transition:background var(--ds-transition-duration-fast,120ms),border-color var(--ds-transition-duration-fast,120ms)}
.dsh-costpanel-switch[aria-checked='true']{border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-state-business-primary)}
.dsh-costpanel-switch-thumb{position:absolute;top:2px;left:2px;width:13px;height:13px;border-radius:50%;background:var(--dsw-alias-label-primary-foreground,var(--dsw-alias-bg-base));box-shadow:var(--dsw-shadow-lv1);transition:transform var(--ds-transition-duration-fast,120ms)}
.dsh-costpanel-switch[aria-checked='true'] .dsh-costpanel-switch-thumb{transform:translateX(15px)}
@media(max-width:1100px){.dsh-costpanel-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.dsh-costpanel-session{grid-template-columns:repeat(2,minmax(0,1fr))}.dsh-costpanel-history-row{grid-template-columns:1.4fr 1fr 1fr}}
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
var name = "dsh-cost-panel-client";
var inject = ["locale", "connection", "sessions", "workspaces", "remote"];
function apply(ctx) {
  ctx.effect(() => installStyles(), "dsh-cost-panel: styles");
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), "dsh-cost-panel: locale");
  const t = ctx.locale.bind(NS);
  const subscribeLocale = typeof ctx.locale.subscribe === "function" ? (listener) => ctx.locale.subscribe(listener) : void 0;
  const controller = new CostPanelController();
  const peakStore = new PeakBudgetStore();
  const peakDialog = new PeakDialogController();
  const createRuntime = () => createCostRuntime(ctx);
  const log2 = (message) => {
    console.log("[dsh-cost-panel]", message);
  };
  ctx.effect(() => peakDialog.attach(t), "dsh-cost-panel: peak dialog");
  ctx.effect(() => createPeakGate({ ctx, store: peakStore, dialog: peakDialog, log: log2 }).start(), "dsh-cost-panel: peak gate");
  ctx.effect(
    () => mountCostSidebarEntry(controller, t, subscribeLocale),
    "dsh-cost-panel: sidebar entry"
  );
  ctx.effect(
    () => mountCostPanel(controller, ctx, t, createRuntime, peakStore),
    "dsh-cost-panel: sidebar panel"
  );
}
return module.exports; } });
//# sourceMappingURL=client.js.map
