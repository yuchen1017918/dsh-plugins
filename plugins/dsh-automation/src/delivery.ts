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

import type { Context } from '@deepseek-ai/cordis'
import type { AutomationRun } from './types.ts'

export interface DeliveryConfig {
  readonly target: string
  readonly maxDigestChars?: number
}

export interface RunCompletionLike {
  readonly status: string
  readonly summary?: string
  readonly error?: { readonly message?: string }
}

interface ProactiveSender {
  send(target: string, text: string): Promise<{ ok?: boolean; error?: string; denied?: boolean }>
}

function getService<T>(ctx: Context, name: string): T | undefined {
  try {
    return ctx.get(name) as T
  } catch {
    return undefined
  }
}

function digestOf(cfg: DeliveryConfig, completion: RunCompletionLike): string {
  const max = cfg.maxDigestChars ?? 500
  const text = completion.status === 'succeeded'
    ? completion.summary ?? '(succeeded, no summary)'
    : `[${completion.status}] ${completion.error?.message ?? '(no error detail)'}`
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`
}

export async function deliverRunOutcome(
  ctx: Context,
  cfg: DeliveryConfig | undefined,
  _run: AutomationRun,
  completion: RunCompletionLike,
): Promise<void> {
  if (cfg === undefined || cfg.target === '') return
  const sender = getService<ProactiveSender>(ctx, 'qq-sender')
  if (sender === undefined) {
    ctx.logger.warn('dsh-automation: delivery configured but the qq-sender service is missing')
    return
  }
  try {
    const result = await sender.send(cfg.target, digestOf(cfg, completion))
    if (result && result.ok !== true) {
      ctx.logger.warn(`dsh-automation: delivery rejected: ${result.error ?? '(unknown)'}`)
    }
  } catch (error) {
    ctx.logger.warn(`dsh-automation: delivery failed: ${error instanceof Error ? error.message : String(error)}`)
  }
}
