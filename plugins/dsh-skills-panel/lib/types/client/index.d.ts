import type { ClientContext } from './contracts.js';
export declare const name = "dsh-skills-panel-client";
export declare const inject: string[];
/**
 * Mount the Skills & MCP workbench: a "Skills & MCP" sidebar entry under the
 * New Session row (community panel convention, aligned with the Task Board /
 * SSH / Memory System / Scheduled Tasks / Cost panel entries) that toggles a
 * fullscreen panel in the conversation column. Data comes from the
 * `remote.skillsMcpPanel` Typert service provided by this plugin's host half.
 */
export declare function apply(ctx: ClientContext): void;
