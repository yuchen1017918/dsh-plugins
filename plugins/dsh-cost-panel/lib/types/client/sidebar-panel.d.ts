/**
 * Sidebar-opened fullscreen panel mounted into the conversation column,
 * following the community convention shared by the Task Board / SSH / Memory
 * System / Scheduled Tasks panels: a root-rendered div appended to the
 * conversation column with mutual exclusion through `dsh-panel-activate` and
 * the shared `data-dsh-*-active` attributes on <html>.
 */
import { PeakBudgetStore } from './peak-budget.js';
import type { ClientContext, CostRuntime, Translate } from './contracts.js';
import type { CostPanelController } from './workspace-controller.js';
export declare const COST_VIEW_SELECTOR = "[data-dsh-cost-panel-view]";
/** Mount the panel; returns the disposer. */
export declare function mountCostPanel(controller: CostPanelController, ctx: ClientContext, t: Translate, createRuntime: () => CostRuntime, peakStore: PeakBudgetStore): () => void;
