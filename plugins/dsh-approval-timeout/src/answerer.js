/**
 * Timeout-guarded approval answerer (fail-closed).
 *
 * The handler races the downstream answerer chain against a watchdog timer:
 * whichever settles first wins. A `next()` that never settles — the hung
 * web answerer of community bugs #1471/#2105 — yields `'unavailable'`, the
 * approval vocabulary's honest fail-closed outcome.
 */

/**
 * Build one answerer closure.
 *
 * @param {object} opts
 * @param {number} opts.timeoutMs watchdog window for the downstream chain.
 * @param {{ warn(message: string): void } | undefined} [opts.logger] optional logger.
 * @param {{ record(entry: object): void } | undefined} [opts.ledger] optional ledger.
 * @returns {(req: object, next: () => Promise<string>) => Promise<string>}
 */
export function createAnswerer({ timeoutMs, logger, ledger }) {
  return function answer(req, next) {
    const signal = req && req.signal
    if (signal && signal.aborted) return Promise.resolve('cancelled')

    let settled = false
    return new Promise((resolve) => {
      let timer = null
      const finish = (outcome) => {
        if (settled) return
        settled = true
        if (timer !== null) clearTimeout(timer)
        if (signal) signal.removeEventListener('abort', onAbort)
        resolve(outcome)
      }
      const onAbort = () => finish('cancelled')

      timer = setTimeout(() => {
        const toolName = req && typeof req.toolName === 'string' ? req.toolName : '(unknown)'
        try {
          if (ledger && typeof ledger.record === 'function') {
            ledger.record({
              outcome: 'unavailable',
              reason: 'approval-answerer-timeout',
              toolName,
              callId: req && req.callId,
              reasonText: req && req.reason,
              sessionId: req && req.agent && req.agent.session && req.agent.session.id,
              timeoutMs,
            })
          }
        } catch {
          /* a ledger failure must never break the fail-closed decision */
        }
        if (logger && typeof logger.warn === 'function') {
          logger.warn(
            `[approval-timeout] no answerer answered "${toolName}" within ${timeoutMs}ms — failing closed as "unavailable"`,
          )
        }
        finish('unavailable')
      }, timeoutMs)

      if (signal) signal.addEventListener('abort', onAbort, { once: true })

      // Enter the promise chain before delegating: a listener that throws
      // synchronously lands in the same rejection path as an async one.
      Promise.resolve()
        .then(() => next())
        .then(
          (outcome) => finish(outcome),
          () => finish('unavailable'),
        )
    })
  }
}
