/**
 * dsh-approval-timeout — Cordis entry for the DSH plugin.
 *
 * Registers a PREPENDED answerer on the `approval/request` waterfall so it
 * wraps the whole downstream answerer chain (web UI via apiproxy, ACP, …):
 * it delegates through `next()` and races the chain against a timeout.
 *
 *   - downstream answers in time  -> outcome passes through untouched
 *   - no answerer answers in time -> `'unavailable'` (fail-closed, honest:
 *     not a user rejection) plus a JSONL ledger record
 *   - the ask is aborted          -> `'cancelled'`
 *
 * Without this guard, a hung answerer leaves the tool call pending forever
 * (community #1471/#2105/#790/#646). The approval service itself only
 * fails closed when NO answerer exists — a present-but-silent answerer
 * hangs it.
 *
 * Config (cordis.patch.yml), all optional:
 *
 *   timeoutMs    watchdog window for the downstream chain  (default 300000)
 *   ledgerPath   JSONL file for timeout records
 *                (default ~/.dsh/approval-timeout/ledger.jsonl)
 *
 * Zero runtime dependencies. The listener is registered with
 * `{ prepend: true }` so mount order in the profile never matters, and
 * untagged root listeners are admitted by the scope filter for every agent
 * (verified: packages/core/scope/src/index.ts `scopeTarget`).
 *
 * @module dsh-approval-timeout
 */

import { createAnswerer } from './src/answerer.js'
import { ApprovalLedger, defaultLedgerPath } from './src/ledger.js'

/** Cordis plugin name used by loader diagnostics. */
export const name = 'dsh-approval-timeout'

/** Services required by this plugin. */
export const inject = []

/** Watchdog window when the config omits `timeoutMs`. */
export const DEFAULT_TIMEOUT_MS = 300000

/** Merge user config over documented defaults; tolerate malformed input. */
function resolveConfig(config) {
  const raw = config && typeof config === 'object' ? config : {}
  return {
    timeoutMs:
      Number.isFinite(raw.timeoutMs) && raw.timeoutMs > 0 ? raw.timeoutMs : DEFAULT_TIMEOUT_MS,
    ledgerPath:
      typeof raw.ledgerPath === 'string' && raw.ledgerPath.length > 0
        ? raw.ledgerPath
        : defaultLedgerPath(),
  }
}

/**
 * Activate the plugin: arm the timeout-guarded answerer ahead of the
 * downstream chain.
 *
 * @param {import('@deepseek-ai/cordis').Context} ctx plugin context
 * @param {object} config raw plugin config from cordis.patch.yml
 */
export function apply(ctx, config) {
  const opts = resolveConfig(config)
  const ledger = new ApprovalLedger({ filePath: opts.ledgerPath, logger: ctx.logger })
  const answer = createAnswerer({ timeoutMs: opts.timeoutMs, logger: ctx.logger, ledger })

  ctx.on('approval/request', answer, { prepend: true })
  ctx.logger.info(
    `[approval-timeout] armed: timeout=${opts.timeoutMs}ms ledger=${opts.ledgerPath}`,
  )
}

export { createAnswerer, ApprovalLedger, defaultLedgerPath }
