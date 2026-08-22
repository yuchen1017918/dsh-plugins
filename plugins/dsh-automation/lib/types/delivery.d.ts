/**
 * Delivery of automation run digests through the proactive QQ sender.
 *
 * dsh-qq-sender (`ctx.get('qq-sender')`) already owns the complete gateway
 * contract: authz decision → gateway-ledger obligation → send → delivered /
 * failed marks, plus boot-sweep redelivery through `gateway-ledger/recovered`
 * with the honest duplicate marker. This module only renders the digest and
 * hands it to that sender.
 *
 * Best-effort by design: a missing qq-sender service or a rejected send is
 * logged, never thrown, and never affects the automation run record.
 */
import type { Context } from '@deepseek-ai/cordis';
import type { AutomationRun } from './types.ts';
export interface DeliveryConfig {
    readonly target: string;
    readonly maxDigestChars?: number;
}
export interface RunCompletionLike {
    readonly status: string;
    readonly summary?: string;
    readonly error?: {
        readonly message?: string;
    };
}
export declare function deliverRunOutcome(ctx: Context, cfg: DeliveryConfig | undefined, _run: AutomationRun, completion: RunCompletionLike): Promise<void>;
