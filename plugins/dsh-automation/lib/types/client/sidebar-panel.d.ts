/**
 * Sidebar-opened panel mounted into the conversation column, following the
 * same community convention as the Task Board / SSH / Memory System panels:
 * a root-rendered div appended to the conversation column with mutual
 * exclusion through the `dsh-panel-activate` event and the shared
 * `data-dsh-*-active` attributes on <html>.
 */
import type { ClientContext, Translate } from './contracts.js';
import type { AutomationRuntime } from './runtime.js';
import type { AutomationPanelController } from './workspace-controller.js';
export declare const AUTOMATION_VIEW_SELECTOR = "[data-dsh-automation-view]";
/** Mount the panel; returns the disposer. */
export declare function mountAutomationPanel(controller: AutomationPanelController, ctx: ClientContext, t: Translate, createRuntime: (scope: {
    sessionId?: string;
    workspaceId?: string;
}) => AutomationRuntime): () => void;
