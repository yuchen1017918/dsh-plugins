/** Cordis Host shell for the cost & token sidebar workbench.
 *  The panel is purely client-side: it reads the dsh-cost-meter ledger and
 *  balance through the remote.costMeter Typert service, so this host half
 *  only exists to publish the Web client bundle. */
import type { Context } from '@deepseek-ai/cordis';
export declare const name = "dsh-cost-panel";
export declare const inject: readonly [];
export declare function apply(_ctx: Context): void;
