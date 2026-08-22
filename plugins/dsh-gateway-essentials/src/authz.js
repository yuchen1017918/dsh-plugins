/**
 * Allowlist authorization engine, distilled from Hermes' gateway
 * (gateway/authz_mixin.py `_is_user_authorized`, MIT, Nous Research).
 *
 * Pure decision logic, no platform coupling: gateway plugins call
 * authorize(source) for every inbound message before running an agent turn.
 *
 * Decision chain (fail-closed, matching Hermes):
 *
 *   1. group chat allowlist       chat-scoped; may authorize even when the
 *                                 platform delivers no user id (anonymous
 *                                 channel posts, sender_chat traffic)
 *   2. bot policy                 platform-level allowBots='all' bypasses the
 *                                 human allowlist
 *   3. no user id                 deny — no identity, no access
 *   4. allow-all flags            platform allowAll, then global allowAll
 *   5. allowlist union            platform allowedUsers ∪ group allowedUsers
 *                                 (group chats) ∪ global allowedUsers;
 *                                 '*' wildcard; telegram-style @domain alias
 *   6. default deny               everything else, always with a reason
 *
 * The Hermes-only branches are intentionally NOT ported: relay upstream
 * delegation, pairing-store grants, adapter self-enforced policies, and
 * per-platform role authorization. When those matter, they belong to the
 * plugin that owns the corresponding transport.
 *
 * @module dsh-gateway-essentials/authz
 */

/** Parse a YAML list or a comma-separated string into a Set of strings. */
export function coerceAllowSet(raw) {
  if (raw === null || raw === undefined) return new Set()
  if (Array.isArray(raw)) {
    return new Set(raw.map((x) => String(x).trim()).filter((x) => x.length > 0))
  }
  return new Set(String(raw).split(',').map((x) => x.trim()).filter((x) => x.length > 0))
}

const GROUP_CHAT_TYPES = new Set(['group', 'forum', 'channel'])

/** Platform policy for names absent from config: everything empty, fail-closed. */
const EMPTY_PLATFORM = Object.freeze({
  allowAll: false,
  allowedUsers: new Set(),
  groupAllowedUsers: new Set(),
  groupAllowedChats: new Set(),
  allowBots: 'none',
})

export class GatewayAuthz {
  /**
   * @param {object} [cfg]
   * @param {boolean} [cfg.allowAll=false] global allow-all (operator opt-in)
   * @param {string[]|string} [cfg.globalAllowedUsers=[]] global user allowlist
   * @param {object} [cfg.platforms={}] per-platform policy keyed by platform
   *   name; each entry: {allowAll, allowedUsers, groupAllowedUsers,
   *   groupAllowedChats, allowBots: 'none'|'mentions'|'all'}
   */
  constructor(cfg = {}) {
    this.allowAll = cfg.allowAll === true
    this.globalAllowedUsers = coerceAllowSet(cfg.globalAllowedUsers)
    this.platforms = {}
    for (const [name, raw] of Object.entries(cfg.platforms || {})) {
      const p = raw || {}
      this.platforms[name] = {
        allowAll: p.allowAll === true,
        allowedUsers: coerceAllowSet(p.allowedUsers),
        groupAllowedUsers: coerceAllowSet(p.groupAllowedUsers),
        groupAllowedChats: coerceAllowSet(p.groupAllowedChats),
        allowBots: p.allowBots === 'all' ? 'all' : p.allowBots === 'mentions' ? 'mentions' : 'none',
      }
    }
  }

  /**
   * Decide whether an inbound message may drive an agent turn.
   *
   * @param {object} source
   * @param {string} source.platform platform name (e.g. 'qqbot', 'telegram', 'weixin')
   * @param {string} [source.chatType='dm'] 'dm' | 'group' | 'forum' | 'channel'
   * @param {string} [source.chatId] chat/group/channel id
   * @param {string} [source.userId] sender user id
   * @param {string} [source.userName] sender display name (diagnostics only)
   * @param {boolean} [source.isBot=false] sender is a bot/automation
   * @returns {{allowed: boolean, reason: string}}
   */
  authorize(source = {}) {
    const platform = source.platform || ''
    const p = this.platforms[platform] || EMPTY_PLATFORM
    const chatType = source.chatType || 'dm'
    const isGroup = GROUP_CHAT_TYPES.has(chatType)
    const userId = source.userId === undefined || source.userId === null ? '' : String(source.userId)
    const chatId = source.chatId === undefined || source.chatId === null ? '' : String(source.chatId)

    // 1. Group chat allowlist — chat-scoped, runs before the user-id guard
    // because some platforms deliver group traffic with no sender id.
    if (isGroup && chatId && p.groupAllowedChats.size > 0) {
      if (p.groupAllowedChats.has('*') || p.groupAllowedChats.has(chatId)) {
        return { allowed: true, reason: 'group-chat-allowlist' }
      }
    }

    // 2. Bot policy: 'all' admits platform bot/automation traffic outright;
    // 'mentions' only when the transport reports the bot was mentioned.
    if (source.isBot === true) {
      if (p.allowBots === 'all') return { allowed: true, reason: 'platform-allow-bots' }
      if (p.allowBots === 'mentions' && source.mentioned === true) {
        return { allowed: true, reason: 'platform-allow-bots-mentions' }
      }
    }

    // 3. No identity, no access.
    if (!userId) {
      return { allowed: false, reason: 'no-user-id' }
    }

    // 4. Explicit allow-all opt-ins.
    if (p.allowAll) return { allowed: true, reason: 'platform-allow-all' }
    if (this.allowAll) return { allowed: true, reason: 'global-allow-all' }

    // 5. Allowlist union. '*' in any list means everyone.
    const ids = new Set([
      ...p.allowedUsers,
      ...(isGroup ? p.groupAllowedUsers : []),
      ...this.globalAllowedUsers,
    ])
    if (ids.has('*')) return { allowed: true, reason: 'wildcard' }
    const check = new Set([userId])
    const at = userId.indexOf('@')
    if (at > 0) check.add(userId.slice(0, at))
    for (const id of check) {
      if (ids.has(id)) return { allowed: true, reason: 'allowlist' }
    }

    // 6. Default deny — fail closed, always with a reason.
    return { allowed: false, reason: 'not-in-allowlist' }
  }

  /**
   * Decision-table dump for tests and diagnostics: every configured policy
   * in a stable order.
   */
  describe() {
    const lines = [
      `allowAll=${this.allowAll}`,
      `globalAllowedUsers=[${[...this.globalAllowedUsers].join(',')}]`,
    ]
    for (const [name, p] of Object.entries(this.platforms)) {
      lines.push(
        `${name}: allowAll=${p.allowAll} allowBots=${p.allowBots} users=[${[...p.allowedUsers].join(',')}] groupUsers=[${[...p.groupAllowedUsers].join(',')}] groupChats=[${[...p.groupAllowedChats].join(',')}]`,
      )
    }
    return lines.join('\n')
  }
}
