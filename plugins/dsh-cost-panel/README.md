# dsh-cost-panel

Cost & token workbench for DeepSeek Harness Web: a **sidebar entry between the
New Session button and the workspace history** that opens a **fullscreen panel**
with the DeepSeek API balance and token/cost usage.

The panel is purely client-side and reads the ledger through the
`remote.costMeter` Typert service provided by the community plugin
[dsh-cost-meter](https://github.com/Han-1413141/dsh-cost-meter)
(install it first — this plugin is its UI companion).

## What it shows

- Official DeepSeek account balance (total / granted / topped-up, manual refresh)
- This-session cost, tokens and cache-hit rate
- Today / month / total token usage (input / cache / output / reasoning) and cost
- Daily history (last 14 days)
- Peak/off-peak pricing notice (UTC windows from the meter config)
- Peak-time send gate toggle + the current session budget (set / spent / left, clear)

## Peak-time gate & session budget

During the official DeepSeek peak windows (Beijing time 09:00–12:00 and
14:00–18:00), sending a message to a DeepSeek model pauses the composer and
asks:

1. **是否在峰时对话?** — 否 cancels the send (draft restored); 是 opens the
   budget input.
2. **输入峰时预算** — a per-session budget in display currency (¥). Enter it
   and the conversation starts.

While a budget is active the plugin tracks the session cost live (through the
cost-meter `costUsage` session projection). When the budget is reached:

3. **是否继续对话?** — 否 cancels the conversation (drops the budget and
   cancels the in-flight turn when one is running); 是 opens the new-budget
   input and the conversation continues.

Gate details:

- Only DeepSeek models are gated (model read from the `modelDirectories`
  service; unknown models are treated as DeepSeek — this instance defaults to
  `deepseek-v4-flash`).
- Peak windows and the exchange rate come from the cost-meter config; when the
  service is unreachable the gate falls back to the official windows
  (01:00–04:00 and 06:00–10:00 UTC) and a 7.2 rate. Data failures never block
  sends (fail-open).
- Budgets persist per session in `localStorage`
  (`dsh-cost-panel:peak-budget:v1`); the feature toggle and per-session
  budgets are managed from the panel's 峰时对话拦截 section.

## Install

```sh
dsh plugin --profile web add github:Han-1413141/dsh-cost-meter
dsh plugin --profile web add file:<this-directory>
# restart dsh web
```

The sidebar entry follows the community `data-dsh-*-entry` convention shared
with the Task Board / SSH / Memory System / Scheduled Tasks panels, with mutual
exclusion through the `dsh-panel-activate` event.

## Build

```sh
node scripts/build.mjs
```
