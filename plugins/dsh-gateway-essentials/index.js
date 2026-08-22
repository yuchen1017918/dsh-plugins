/**
 * dsh-gateway-essentials — Cordis entry for the DSH plugin.
 *
 * Wires the two distilled Hermes-gateway pieces into a dsh host:
 *
 *   ctx.get('gateway-ledger')  DeliveryLedger instance (see ./src/ledger.js)
 *   ctx.get('gateway-authz')   GatewayAuthz instance   (see ./src/authz.js)
 *
 * and emits `gateway-ledger/recovered` on the context event bus for every
 * obligation claimed by the boot sweep, so a platform gateway plugin can
 * subscribe and redeliver:
 *
 *   ctx.on('gateway-ledger/recovered', (row) => {
 *     const text = row.needsMarker ? RECOVERED_MARKER + row.content : row.content
 *     send(row.platform, row.chatId, row.threadId, text)
 *   })
 *
 * One model-visible tool is registered: `gateway_ledger_status` (counts by
 * state plus recent rows) so the agent or an operator can inspect the ledger
 * from a session.
 *
 * Config (cordis.patch.yml), all optional:
 *
 *   ledger.dbPath               ledger SQLite file path
 *   ledger.maxAttempts          redelivery budget              (default 3)
 *   ledger.staleAfterSeconds    abandon cutoff                 (default 86400)
 *   ledger.retentionSeconds     delivered/abandoned retention  (default 604800)
 *   ledger.maxRows              hard row cap                   (default 500)
 *   ledger.deliverablePlatforms platforms claimable this boot  (default: all)
 *   authz.allowAll              global allow-all               (default false)
 *   authz.globalAllowedUsers    global user allowlist          (default [])
 *   authz.platforms.<name>.{allowAll, allowedUsers,
 *     groupAllowedUsers, groupAllowedChats, allowBots}
 *
 * Fail-closed by design: with no allowlists configured, every authorize()
 * call denies (reason 'not-in-allowlist'); ledger failures never block a
 * send.
 *
 * @module dsh-gateway-essentials
 */

import { DeliveryLedger, RECOVERED_MARKER } from './src/ledger.js'
import { GatewayAuthz } from './src/authz.js'

/** Cordis plugin name used by loader diagnostics. */
export const name = 'dsh-gateway-essentials'

/** Services required by this plugin. */
export const inject = ['tools']

const TOOL_DEFINITION = {
  name: 'gateway_ledger_status',
  description:
    'Inspect the delivery ledger of the IM gateway: obligation counts by state ' +
    'and the most recent rows. Read-only diagnostics.',
  parameters: {
    type: 'object',
    properties: {
      limit: { type: 'number', description: 'Maximum recent rows to return (default 20)' },
    },
    required: [],
  },
  output: {
    schema: {
      type: 'object',
      additionalProperties: false,
      required: ['counts', 'recent', 'openError'],
      properties: {
        counts: { type: 'object', additionalProperties: true },
        recent: {
          type: 'array',
          items: { type: 'object', additionalProperties: true },
        },
        openError: { type: 'string' },
      },
    },
    render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
  },
}

/** Merge user config over documented defaults; tolerate malformed input. */
function resolveConfig(config) {
  const c = config && typeof config === 'object' ? config : {}
  const ledger = c.ledger && typeof c.ledger === 'object' ? c.ledger : {}
  const authz = c.authz && typeof c.authz === 'object' ? c.authz : {}
  return {
    ledger: {
      dbPath: typeof ledger.dbPath === 'string' ? ledger.dbPath : undefined,
      maxAttempts: Number.isInteger(ledger.maxAttempts) ? ledger.maxAttempts : undefined,
      staleAfterSeconds: Number.isFinite(ledger.staleAfterSeconds) ? ledger.staleAfterSeconds : undefined,
      retentionSeconds: Number.isFinite(ledger.retentionSeconds) ? ledger.retentionSeconds : undefined,
      maxRows: Number.isInteger(ledger.maxRows) ? ledger.maxRows : undefined,
      deliverablePlatforms: ledger.deliverablePlatforms === undefined ? null : ledger.deliverablePlatforms,
    },
    authz: {
      allowAll: authz.allowAll === true,
      globalAllowedUsers: authz.globalAllowedUsers,
      platforms: authz.platforms && typeof authz.platforms === 'object' ? authz.platforms : {},
    },
  }
}

/**
 * Activate the plugin: instantiate both engines, publish them as services,
 * run the boot sweep (emitting recovered rows for gateway plugins to
 * redeliver), and register the status tool.
 *
 * @param {import('@deepseek-ai/cordis').Context} ctx plugin context
 * @param {object} config raw plugin config from cordis.patch.yml
 */
export function apply(ctx, config) {
  const opts = resolveConfig(config)
  const ledgerCfg = Object.fromEntries(
    Object.entries(opts.ledger).filter(([, v]) => v !== undefined),
  )
  const ledger = new DeliveryLedger({ ...ledgerCfg, logger: ctx.logger })
  const authz = new GatewayAuthz(opts.authz)

  ctx.provide('gateway-ledger', ledger)
  ctx.provide('gateway-authz', authz)

  // Boot sweep: claim obligations left behind by a dead host and hand them
  // to gateway plugins over the event bus. Claimed rows carry needsMarker
  // when the crash may have happened mid-send (honest at-least-once).
  const recovered = ledger.sweepRecoverable({
    deliverablePlatforms: opts.ledger.deliverablePlatforms,
  })
  for (const row of recovered) {
    ctx.logger.info(
      `[gateway-ledger] recovered ${row.obligationId} (${row.platform}/${row.chatId}, attempts=${row.attempts}${row.needsMarker ? ', marker' : ''})`,
    )
    if (typeof ctx.emit === 'function') {
      ctx.emit('gateway-ledger/recovered', row)
    }
  }

  // Also expose a no-DSH helper: subscribe callback via config function is
  // impossible through YAML, so the event bus is the integration seam.
  ctx.logger.info(
    `[gateway-authz] policy loaded: ${authz.describe().split('\n').length} entries; fail-closed=${!opts.authz.allowAll}`,
  )

  const disposer = ctx.tools.register({
    ...TOOL_DEFINITION,
    execute: async (args) => {
      const limit = args && typeof args === 'object' && Number.isInteger(args.limit) ? args.limit : 20
      return ledger.statusObject(limit)
    },
  })

  ctx.on('dispose', () => {
    try {
      disposer()
    } catch {
      /* registration disposal is best-effort */
    }
    ledger.close()
  })
}

export { DeliveryLedger, GatewayAuthz, RECOVERED_MARKER }
