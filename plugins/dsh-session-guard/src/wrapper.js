/**
 * In-place wrapping of the shared SessionPersistence instance.
 *
 * All consumers talk to the same service singleton, so shadowing its methods
 * once guards every call path (session sidebar list, projection cache, cold
 * history loading). A marker property makes re-application idempotent across
 * patch-layer HMR re-applies.
 */

import path from 'node:path'

const WRAPPED = Symbol.for('dsh-session-guard.wrapped')

/** Corruption errors that name their artifact path in the message. */
function extractPathFromError(error) {
  const message = typeof error?.message === 'string' ? error.message : ''
  const match = message.match(/"([^"]+session\.jsonl(?:\.zstd)?)"/)
  if (match) return match[1]
  const bare = message.match(/(\/[^\s"']*session\.jsonl(?:\.zstd)?)/)
  return bare ? bare[1] : undefined
}

/**
 * Guard one persistence instance.
 *
 * @param {object} persistence the shared sessionPersistence singleton.
 * @param {object} opts
 * @param {object} opts.store QuarantineStore instance.
 * @param {string} opts.sessionsRoot backend sessions root.
 * @param {() => Promise<{ quarantined: object[] }>} [opts.sweepNow] lazy sweep runner.
 * @param {{ warn(message: string): void } | undefined} [opts.logger]
 * @returns {object} the same instance, now guarded.
 */
export function wrapPersistence(persistence, { store, sessionsRoot, sweepNow, logger }) {
  if (!persistence || persistence[WRAPPED]) return persistence
  persistence[WRAPPED] = true

  const wrapList = (name) => {
    const original = persistence[name].bind(persistence)
    persistence[name] = async (signal) => {
      try {
        return await original(signal)
      } catch (error) {
        // One corrupt artifact can sink the whole list. Sweep once; when the
        // sweep quarantined anything, retry; otherwise surface the original.
        let quarantined = 0
        try {
          const result = await (sweepNow ? sweepNow() : store.sweep(sessionsRoot))
          quarantined = result?.quarantined?.length ?? 0
        } catch {
          quarantined = 0
        }
        if (quarantined > 0) return original(signal)
        throw error
      }
    }
  }

  const wrapLoadLike = (name) => {
    const original = persistence[name].bind(persistence)
    persistence[name] = async (...args) => {
      try {
        return await original(...args)
      } catch (error) {
        const artifact = extractPathFromError(error)
        if (artifact) {
          await store.quarantine(artifact, sessionsRoot, `load-failure: ${name}`)
        }
        throw error
      }
    }
  }

  wrapList('list')
  wrapList('listSnapshots')
  wrapLoadLike('load')
  wrapLoadLike('inspect')

  if (logger && typeof logger.info === 'function') {
    logger.info('[session-guard] sessionPersistence guarded: list sweep-retry, load/inspect quarantine-on-corruption')
  }
  return persistence
}

export { extractPathFromError, WRAPPED }
