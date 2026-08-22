/**
 * DOM-injected sidebar entry under the New Session row, following the
 * community panel convention shared by the Task Board / SSH / Memory System /
 * Scheduled Tasks entries (data-dsh-*-entry family, self-healing
 * MutationObserver, aligned insertion order). The DSH sidebar exposes no
 * official slot between the New Session button and the session list, so this
 * matches the established third-party pattern instead of forking the shell.
 */
import type { Translate } from './contracts.js';
import type { CostPanelController } from './workspace-controller.js';
export declare const COST_ENTRY_SELECTOR = "[data-dsh-cost-panel-entry]";
/** Mount the sidebar entry; returns the disposer (safe to call at cleanup). */
export declare function mountCostSidebarEntry(controller: CostPanelController, t: Translate, subscribeLocale?: (listener: () => void) => () => void): () => void;
