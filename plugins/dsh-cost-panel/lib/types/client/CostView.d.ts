/** Fullscreen cost & token view: DeepSeek API balance plus per-session /
 *  daily / monthly / total token usage and cost, rendered from the
 *  dsh-cost-meter ledger snapshot. Ledger costs are USD; the balance is
 *  already display currency — the two formatting helpers keep that split.
 *  All colors come from --dsw-* theme tokens. */
import type { CostViewProps, PeakGatePanelProps } from './contracts.js';
export declare function CostView({ t, useCostState, sessionId, refresh, refreshBalance, usePeakState, setPeakEnabled, clearBudget, }: CostViewProps & {
    sessionId: string;
} & PeakGatePanelProps): JSX.Element;
