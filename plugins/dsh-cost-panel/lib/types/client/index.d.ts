import type { ClientContext } from './contracts.js';
export declare const name = "dsh-cost-panel-client";
export declare const inject: string[];
/**
 * Mount the cost & token workbench: a "Cost & usage" sidebar entry under the
 * New Session row (community panel convention, aligned with the Task Board /
 * SSH / Memory System / Scheduled Tasks entries) that toggles a fullscreen
 * panel in the conversation column. Data comes from the dsh-cost-meter
 * `remote.costMeter` Typert service (ledger + official balance).
 *
 * It also hosts the peak-hour gate: before a DeepSeek send during peak
 * pricing windows the composer path is paused with a 「是否在峰时对话」
 * dialog (否 cancels, 是 asks for a per-session budget), and reaching the
 * budget pops 「是否继续对话」 (否 cancels the in-flight turn, 是 asks for
 * a fresh budget).
 */
export declare function apply(ctx: ClientContext): void;
