/**
 * Proactive QQ sender, distilled for dsh-qq-sender.
 *
 * Wraps the official @tencent-connect/qqbot-nodejs QQBot in REST-only mode:
 * the constructor builds the API/token layer and `start()` is never called,
 * so no second WebSocket gateway connection is opened next to dsh-qqbot's.
 *
 * Every send passes through the dsh-gateway-essentials delivery ledger when
 * available (best-effort: sends never block on ledger failures):
 *
 *   recordObligation (pending) → markAttempting → send → delivered | failed
 *
 * and the plugin entry subscribes `gateway-ledger/recovered` to redeliver
 * rows claimed after a crash (with the honest ♻️ marker when ambiguous).
 *
 * Authz: when the gateway-authz service is present, each send is checked
 * against the `qqbot` platform policy before the API call; a deny is a
 * definitive `failed` in the ledger, never a silent drop.
 *
 * @module dsh-qq-sender/sender
 */

import { QQBot } from '@tencent-connect/qqbot-nodejs'

/**
 * @param {object} opts
 * @param {string} opts.appId QQ Open Platform AppID
 * @param {string} opts.appSecret QQ Open Platform AppSecret
 * @param {object} [opts.logger] logger with debug/info/warn/error
 * @param {object} [opts.ledger] DeliveryLedger from dsh-gateway-essentials (optional)
 * @param {object} [opts.authz] GatewayAuthz from dsh-gateway-essentials (optional)
 * @param {string} [opts.defaultTarget] openid used when the caller omits a target
 * @param {boolean} [opts.markdownSupport=true] bot account has markdown permission
 * @param {object} [opts.botOverride] test seam: replace the SDK instance
 */
export class QQSender {
  constructor(opts = {}) {
    this.opts = opts
    this.logger = opts.logger || console
    this.ledger = opts.ledger || null
    this.authz = opts.authz || null
    this.defaultTarget = opts.defaultTarget || ''
    this.sessionRef = `qqproactive:${opts.appId || 'bot'}`
    this.bot = opts.botOverride || new QQBot({
      appId: opts.appId,
      appSecret: opts.appSecret,
      markdownSupport: opts.markdownSupport !== false,
      logger: this.logger,
    })
  }

  _log(level, message) {
    try {
      const fn = this.logger[level]
      if (typeof fn === 'function') fn(`[qq-sender] ${message}`)
    } catch {
      /* logging must never break a send */
    }
  }

  /**
   * Resolve the real openid for a send: explicit target wins, then the
   * literal 'owner'/'me' alias, then the configured defaultTarget.
   * @returns {string} openid, or '' when no target is resolvable.
   */
  resolveTarget(target) {
    if (target === 'owner' || target === 'me') return this.defaultTarget
    if (typeof target === 'string' && target.length > 0) return target
    return this.defaultTarget
  }

  /**
   * Authorize a send against the qqbot platform policy. Missing authz
   * service is NOT a bypass: absent policy means the operator runs without
   * the gateway-essentials guard, which the README documents explicitly.
   * @returns {{allowed: boolean, reason: string}}
   */
  authorize(targetId) {
    if (!this.authz) return { allowed: true, reason: 'no-authz-service' }
    return this.authz.authorize({
      platform: 'qqbot',
      chatType: 'dm',
      chatId: targetId,
      userId: targetId,
    })
  }

  /**
   * Send text (markdown) to one QQ user.
   *
   * @param {string} target openid or the 'owner' alias
   * @param {string} text message body (markdown)
   * @returns {Promise<{ok: boolean, messageId?: string, error?: string, denied?: boolean}>}
   *   never throws — platform failures come back as ok:false with error.
   */
  async send(target, text) {
    const targetId = this.resolveTarget(target)
    if (!targetId) {
      return { ok: false, error: 'no target: pass an openid or configure defaultTarget' }
    }
    const decision = this.authorize(targetId)
    if (!decision.allowed) {
      this._log('warn', `send denied for ${targetId}: ${decision.reason}`)
      this._ledgerMark(targetId, text, 'failed', `denied: ${decision.reason}`)
      return { ok: false, denied: true, error: `authorization denied: ${decision.reason}` }
    }
    const obligationId = this._ledgerRecord(targetId, text)
    try {
      this._ledgerMarkById(obligationId, 'attempting')
      const response = await this.bot.sendMarkdown(
        { scope: 'c2c', targetId },
        text,
      )
      this._ledgerMarkById(obligationId, 'delivered')
      this._log('info', `sent to ${targetId}: ${String(response && response.id ? response.id : 'ok')}`)
      return { ok: true, messageId: response && response.id ? String(response.id) : undefined }
    } catch (err) {
      const message = String(err && err.message ? err.message : err)
      this._ledgerMarkById(obligationId, 'failed', message)
      this._log('error', `send failed to ${targetId}: ${message}`)
      return { ok: false, error: message }
    }
  }

  /**
   * Redeliver a ledger-recovered row (subscribed from the gateway ledger).
   * @returns {Promise<{ok: boolean, error?: string}>}
   */
  async redeliver(row) {
    if (!row || row.platform !== 'qqbot') return { ok: false, error: 'not a qqbot row' }
    const text = row.needsMarker ? RECOVERED_MARKER + row.content : row.content
    const result = await this.send(row.chatId, text)
    return result
  }

  _ledgerRecord(targetId, text) {
    if (!this.ledger) return ''
    try {
      const id = this.ledger.computeObligationId(this.sessionRef, String(Date.now()), text)
      this.ledger.recordObligation({
        obligationId: id,
        sessionKey: this.sessionRef,
        platform: 'qqbot',
        chatId: targetId,
        content: text,
      })
      return id
    } catch {
      return ''
    }
  }

  _ledgerMark(targetId, text, state, error) {
    const id = this._ledgerRecord(targetId, text)
    if (id) this._ledgerMarkById(id, state, error)
  }

  _ledgerMarkById(id, state, error = '') {
    if (!id || !this.ledger) return
    try {
      if (state === 'attempting') this.ledger.markAttempting(id)
      else if (state === 'delivered') this.ledger.markDelivered(id)
      else this.ledger.markFailed(id, error)
    } catch {
      /* ledger is best-effort by design */
    }
  }

  /** Stop background work (the REST-only bot has none); kept for symmetry. */
  close() {
    try {
      if (typeof this.bot.stop === 'function') this.bot.stop()
    } catch {
      /* best-effort */
    }
  }
}

/** Honest at-least-once marker for redelivered rows (from gateway-essentials). */
export const RECOVERED_MARKER =
  '♻️ Recovered reply — the host restarted during delivery, so this may be a duplicate:\n\n'
