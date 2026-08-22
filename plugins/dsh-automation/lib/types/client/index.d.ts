import type { ClientContext } from './contracts.js';
export declare const name = "dsh-automation-client";
export declare const inject: string[];
/**
 * Mount the Automations workbench as a sidebar panel: a "Scheduled tasks"
 * entry under the New Session row (community panel convention, aligned with
 * the Task Board / SSH / Memory System entries) that toggles the panel in
 * the conversation column. The old in-conversation view tab is retired.
 */
export declare function apply(ctx: ClientContext): void;
