/**
 * dsh-qq-sender — Cordis entry: proactive QQ messaging for dsh agents.
 *
 * Provides:
 *   ctx.get('qq-sender')       QQSender instance (programmatic sends)
 *   tool `qq_send_message`     model-facing proactive send
 *
 * and subscribes `gateway-ledger/recovered` so messages owed at crash time
 * are redelivered after the boot sweep (honest at-least-once).
 *
 * Requires dsh-gateway-essentials for the ledger/authz integration
 * (optional: absent services degrade to plain sends, documented in README).
 *
 * Config (cordis.patch.yml):
 *   appId / appSecret     QQ bot credentials (env QQBOT_APPID/QQBOT_SECRET fallback)
 *   defaultTarget         openid used for the 'owner' alias and target-less calls
 *   markdownSupport       default true
 *
 * @module dsh-qq-sender
 */

import { QQSender } from './src/sender.js'

/** Cordis plugin name used by loader diagnostics. */
export const name = 'dsh-qq-sender'

/** Services required by this plugin. */
export const inject = ['tools']

const TOOL_DEFINITION = {
  name: 'qq_send_message',
  description:
    'Proactively send a QQ private message to a user. Target is a QQ openid ' +
    "or 'owner' for the configured owner. Fails cleanly when the platform " +
    'rejects the send (e.g. the user has not interacted recently).',
  parameters: {
    type: 'object',
    required: ['target', 'text'],
    properties: {
      target: {
        type: 'string',
        description: "QQ user openid, or 'owner' for the configured default",
      },
      text: {
        type: 'string',
        description: 'Message body (QQ markdown supported)',
      },
    },
  },
  output: {
    schema: {
      type: 'object',
      additionalProperties: false,
      required: ['ok', 'messageId', 'error'],
      properties: {
        ok: { type: 'boolean' },
        messageId: { type: 'string' },
        error: { type: 'string' },
      },
    },
    render: (_args, value) => [{
      type: 'text',
      text: value.ok
        ? `QQ message sent${value.messageId ? ` (id ${value.messageId})` : ''}`
        : `QQ send failed: ${value.error}`,
    }],
  },
}

/** Merge user config over documented defaults; tolerate malformed input. */
function resolveConfig(config) {
  const c = config && typeof config === 'object' ? config : {}
  return {
    appId: typeof c.appId === 'string' ? c.appId : process.env.QQBOT_APPID || '',
    appSecret: typeof c.appSecret === 'string' ? c.appSecret : process.env.QQBOT_SECRET || '',
    defaultTarget: typeof c.defaultTarget === 'string' ? c.defaultTarget : '',
    markdownSupport: c.markdownSupport !== false,
  }
}

/**
 * Activate the plugin: build the REST-only sender, publish it as a service,
 * register the send tool, and hook ledger recovery for redelivery.
 *
 * @param {import('@deepseek-ai/cordis').Context} ctx plugin context
 * @param {object} config raw plugin config from cordis.patch.yml
 */
export function apply(ctx, config) {
  const opts = resolveConfig(config)
  if (!opts.appId || !opts.appSecret) {
    ctx.logger.warn('[qq-sender] appId/appSecret not configured; plugin inactive (tool not registered)')
    return
  }

  // Optional integration: read services WITHOUT hard requires, so the
  // sender still works when dsh-gateway-essentials is not installed.
  let ledger = null
  let authz = null
  try {
    ledger = ctx.get('gateway-ledger', false) || null
  } catch {
    ledger = null
  }
  try {
    authz = ctx.get('gateway-authz', false) || null
  } catch {
    authz = null
  }

  const sender = new QQSender({ ...opts, ledger, authz, logger: ctx.logger })
  ctx.provide('qq-sender', sender)

  ctx.logger.info(
    `[qq-sender] ready${opts.defaultTarget ? ` (defaultTarget=${opts.defaultTarget.slice(0, 6)}…)` : ''} ledger=${ledger ? 'on' : 'off'} authz=${authz ? 'on' : 'off'}`,
  )

  const disposer = ctx.tools.register({
    ...TOOL_DEFINITION,
    execute: async (args) => {
      const target = args && typeof args.target === 'string' ? args.target : ''
      const text = args && typeof args.text === 'string' ? args.text : ''
      if (!text) return { ok: false, messageId: '', error: 'text is required' }
      const result = await sender.send(target, text)
      return { ok: result.ok, messageId: result.messageId || '', error: result.error || '' }
    },
  })

  // Crash recovery: rows claimed by the gateway ledger's boot sweep come
  // back through this event; redeliver qqbot rows with the honest marker.
  ctx.on('gateway-ledger/recovered', (row) => {
    if (!row || row.platform !== 'qqbot') return
    ctx.logger.info(`[qq-sender] redelivering recovered ${row.obligationId} to ${row.chatId}`)
    void sender.redeliver(row)
  })

  ctx.on('dispose', () => {
    try {
      disposer()
    } catch {
      /* best-effort */
    }
    sender.close()
  })
}

export { QQSender }
