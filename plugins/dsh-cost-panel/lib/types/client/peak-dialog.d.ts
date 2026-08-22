/** Peak-hour gate modal dialogs: a promise-backed controller plus the
 *  body-level React overlay. Four stages share one view:
 *  - peak            「是否在峰时对话」 (decision)
 *  - budget          「输入峰时预算」 (number input)
 *  - continue        「是否继续对话」 (decision, budget exceeded)
 *  - continue-budget 「输入新预算」 (number input, prefilled)
 *  Esc resolves cancel / null; Enter confirms the primary action. */
import type { Translate } from './contracts.js';
export type DialogStage = 'peak' | 'budget' | 'continue' | 'continue-budget';
export type DialogDecision = 'proceed' | 'cancel';
/** Everything the view needs; numbers are already display currency. */
export interface DialogParams {
    readonly stage: DialogStage;
    readonly sessionId: string;
    /** Beijing-time peak ranges (peak stage only). */
    readonly peakLabel: string;
    /** Current budget amount (continue stages only, 0 otherwise). */
    readonly budget: number;
    /** Amount spent since the budget was set (continue stages only). */
    readonly spent: number;
    readonly symbol: string;
    readonly decimals: number;
    /** Prefilled input value (continue-budget stage only). */
    readonly prefill: number;
}
export type DialogResult = DialogDecision | number | null;
/** Promise-backed modal host; one dialog open at a time. */
export declare class PeakDialogController {
    private pending;
    private readonly listeners;
    private translate;
    private root;
    private host;
    private disposed;
    getSnapshot: () => DialogParams | null;
    subscribe: (listener: () => void) => (() => void);
    /** Whether a dialog is open, optionally for one session. */
    isOpen(sessionId?: string): boolean;
    /** Bind the translator and install the lazy body-level host. Returns the disposer. */
    attach(t: Translate): () => void;
    /** Open a decision dialog (peak / continue stages). */
    askDecision(info: DialogParams): Promise<DialogDecision>;
    /** Open a budget-input dialog (budget / continue-budget stages). */
    askBudget(info: DialogParams): Promise<number | null>;
    /** Called by the view buttons. */
    resolve(result: DialogResult): void;
    private open;
    private ensureMounted;
    private emit;
}
