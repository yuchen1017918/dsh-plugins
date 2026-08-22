/**
 * Sidebar-opened fullscreen panel mounted into the conversation column,
 * following the community convention shared by the Task Board / SSH / Memory
 * System / Scheduled Tasks / Cost panel: a root-rendered div appended to the
 * conversation column with mutual exclusion through `dsh-panel-activate` and
 * the shared `data-dsh-*-active` attributes on <html>.
 *
 * Exclusion protocol (compatible with the panels already installed):
 *  - opening broadcasts detail 'taskboard'/'ssh'/'automation'/'mnemon' (the
 *    details the cost panel listens to), then announces 'skills-panel';
 *  - this panel closes on 'taskboard'/'ssh'/'automation'/'mnemon'/'cost-panel',
 *    so opening the cost panel (which announces 'cost-panel') closes this one.
 */
import type { PanelRuntime, Translate } from './contracts.js';
import type { SkillsMcpController } from './workspace-controller.js';
export declare const PANEL_VIEW_SELECTOR = "[data-dsh-skills-panel-view]";
/** Mount the panel; returns the disposer. */
export declare function mountPanel(controller: SkillsMcpController, t: Translate, createRuntime: () => PanelRuntime): () => void;
