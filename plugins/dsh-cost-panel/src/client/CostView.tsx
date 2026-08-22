/** Fullscreen cost & token view: DeepSeek API balance plus per-session /
 *  daily / monthly / total token usage and cost, rendered from the
 *  dsh-cost-meter ledger snapshot. Ledger costs are USD; the balance is
 *  already display currency — the two formatting helpers keep that split.
 *  All colors come from --dsw-* theme tokens. */

import type { CostViewProps, PeakGatePanelProps, Translate } from './contracts.js'
import type { CostState, DayAggregate } from './runtime.js'
import { formatDisplay, spentDisplay, toDisplay } from './peak-budget.js'

const fmtTokens = (n: number): string => {
  if (!Number.isFinite(n)) return '—'
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return String(Math.round(n))
}

/** Display-currency value (official balance fields are already converted). */
const fmtDisplay = (state: CostState | null, n: number): string => {
  if (!Number.isFinite(n)) return '—'
  const symbol = state?.config?.symbol ?? '¥'
  const decimals = state?.config?.decimals ?? 2
  return formatDisplay(n, symbol, decimals)
}

/** Ledger cost (USD) → display currency. */
const fmtCost = (state: CostState | null, usd: number): string => {
  if (!Number.isFinite(usd)) return '—'
  return fmtDisplay(state, toDisplay(usd, state?.config?.exchangeRate))
}

/** Peak windows are UTC hours in the meter config (billing uses getUTCHours). */
function isPeakNow(state: CostState): boolean {
  const { peakEnabled, peakWindows } = state.config ?? {}
  if (peakEnabled !== true || !Array.isArray(peakWindows) || peakWindows.length === 0) return false
  const now = state.meta?.now ?? Date.now()
  const hour = new Date(now).getUTCHours()
  return peakWindows.some((w) => {
    if (typeof w?.start !== 'number' || typeof w?.end !== 'number') return false
    if (w.start <= w.end) return hour >= w.start && hour < w.end
    return hour >= w.start || hour < w.end
  })
}

function sumTokens(day: DayAggregate | { input?: number; output?: number; cacheRead?: number; cacheWrite?: number; reasoning?: number } | undefined): number {
  if (day === undefined) return 0
  return (day.input ?? 0) + (day.output ?? 0) + (day.cacheRead ?? 0) + (day.cacheWrite ?? 0) + (day.reasoning ?? 0)
}

interface MetricCardProps {
  readonly t: Translate
  readonly label: string
  readonly value: string
  readonly hint?: string
  readonly attention?: boolean
  readonly error?: boolean
}

function MetricCard({ t, label, value, hint, attention, error }: MetricCardProps): JSX.Element {
  const cls = ['dsh-costpanel-stat']
  if (attention === true) cls.push('is-attention')
  if (error === true) cls.push('is-error')
  return (
    <div className={cls.join(' ')}>
      <span>{label}</span>
      <strong>{value}</strong>
      {hint !== undefined && hint !== '' ? <small title={hint}>{hint}</small> : null}
    </div>
  )
}

export function CostView({
  t,
  useCostState,
  sessionId,
  refresh,
  refreshBalance,
  usePeakState,
  setPeakEnabled,
  clearBudget,
}: CostViewProps & { sessionId: string } & PeakGatePanelProps): JSX.Element {
  const snapshot = useCostState((s) => s)
  const state = snapshot.state
  const session = state?.today?.sessions?.find((s) => s.id === sessionId)
  const peak = usePeakState((s) => s)
  const budget = peak.records[sessionId]
  const rate = state?.config?.exchangeRate
  const sessionCostUsd = session?.cost ?? 0
  const budgetSpent = budget === undefined ? 0 : spentDisplay(budget, sessionCostUsd, rate)
  const budgetLeft = budget === undefined ? 0 : Math.max(0, budget.amount - budgetSpent)

  return (
    <div className="dsh-costpanel-shell">
      <header className="dsh-costpanel-header">
        <div className="dsh-costpanel-heading">
          <span className="dsh-costpanel-logo">
            <svg viewBox="0 0 16 16" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
              <circle cx="8" cy="8" r="5.5" />
              <path d="M8 5.5v5M5.9 7.2c.3-1 1.2-1.7 2.1-1.7s1.9.7 2.2 1.7c.3 1-.3 1.9-1.3 2.1-.9.2-1.8.1-2.7.2" />
            </svg>
          </span>
          <div>
            <span className="dsh-costpanel-kicker">{t('header.eyebrow')}</span>
            <h1>{t('header.title')}</h1>
            <p>{t('header.subtitle')}</p>
          </div>
        </div>
        <div className="dsh-costpanel-header-actions">
          <button type="button" className="dsh-costpanel-button dsh-costpanel-button--ghost" onClick={() => { void refresh() }}>
            <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
              <path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v2.4h-2.4" />
            </svg>
            {t('actions.refresh')}
          </button>
        </div>
      </header>

      {snapshot.status === 'loading' && state === null ? (
        <div className="dsh-costpanel-centered">
          <span className="dsh-costpanel-loader">
            <svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
              <path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9" />
            </svg>
          </span>
          <h2>{t('state.loading')}</h2>
        </div>
      ) : snapshot.status === 'error' && state === null ? (
        <div className="dsh-costpanel-centered">
          <span className="dsh-costpanel-error-icon">!</span>
          <h2>{t('state.unavailable')}</h2>
          <p>{snapshot.error}</p>
          <button type="button" className="dsh-costpanel-button dsh-costpanel-button--primary" onClick={() => { void refresh() }}>
            {t('actions.retry')}
          </button>
        </div>
      ) : (
        <>
          {snapshot.status === 'error' ? <div className="dsh-costpanel-inline-error">{snapshot.error}</div> : null}

          {isPeakNow(state!) ? (
            <div className="dsh-costpanel-peak">
              <strong>{t('peak.active')}</strong>
              <span>{t('peak.hint')}</span>
            </div>
          ) : null}

          <section className="dsh-costpanel-stats">
            <MetricCard
              t={t}
              label={t('stats.balance')}
              value={state!.balance?.status === 'ok' ? fmtDisplay(state, state!.balance.totalBalance) : '—'}
              hint={state!.balance?.status === 'error' ? state!.balance.message : state!.balance?.status === 'ok' ? t('stats.balanceHint') : t('stats.balanceOff')}
              attention={state!.balance?.status === 'error'}
            />
            <MetricCard
              t={t}
              label={t('stats.session')}
              value={session !== undefined ? fmtCost(state, session.cost) : '—'}
              hint={session !== undefined ? t('stats.sessionHint', { tokens: fmtTokens(sumTokens(session)) }) : t('stats.noSessionData')}
            />
            <MetricCard
              t={t}
              label={t('stats.today')}
              value={fmtCost(state, state!.today?.cost ?? 0)}
              hint={t('stats.todayHint', { tokens: fmtTokens(sumTokens(state?.today)) })}
            />
            <MetricCard
              t={t}
              label={t('stats.month')}
              value={fmtCost(state, state!.month?.cost ?? 0)}
              hint={t('stats.monthHint', { tokens: fmtTokens(sumTokens(state?.month)) })}
            />
          </section>

          <section className="dsh-costpanel-section">
            <div className="dsh-costpanel-section-heading">
              <h2>{t('gate.title')}</h2>
              <p>{t('gate.hint')}</p>
            </div>
            <div className="dsh-costpanel-gate">
              <div className="dsh-costpanel-gate-row">
                <span>{t('gate.enable')}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={peak.enabled}
                  className="dsh-costpanel-switch"
                  onClick={() => { setPeakEnabled(!peak.enabled) }}
                >
                  <span className="dsh-costpanel-switch-thumb" />
                </button>
              </div>
              {budget !== undefined ? (
                <div className="dsh-costpanel-gate-row">
                  <span>{t('gate.sessionBudget')}</span>
                  <strong>{formatDisplay(budget.amount, state?.config?.symbol ?? '¥', state?.config?.decimals)}</strong>
                  <small>{t('gate.spentOf', {
                    spent: formatDisplay(budgetSpent, state?.config?.symbol ?? '¥', state?.config?.decimals),
                    remaining: formatDisplay(budgetLeft, state?.config?.symbol ?? '¥', state?.config?.decimals),
                  })}</small>
                  <button
                    type="button"
                    className="dsh-costpanel-button dsh-costpanel-button--ghost"
                    onClick={() => { clearBudget(sessionId) }}
                  >
                    {t('gate.clearBudget')}
                  </button>
                </div>
              ) : (
                <div className="dsh-costpanel-gate-row">
                  <span>{t('gate.noBudget')}</span>
                </div>
              )}
            </div>
          </section>

          {state!.balance?.status === 'ok' ? (
            <section className="dsh-costpanel-balance-row">
              <div><span>{t('balance.granted')}</span><strong>{fmtDisplay(state, state!.balance.grantedBalance)}</strong></div>
              <div><span>{t('balance.toppedUp')}</span><strong>{fmtDisplay(state, state!.balance.toppedUpBalance)}</strong></div>
              <div><span>{t('balance.currency')}</span><strong>{state!.balance.currency}</strong></div>
              <button
                type="button"
                className="dsh-costpanel-button dsh-costpanel-button--ghost"
                onClick={() => { void refreshBalance() }}
              >
                <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
                  <path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v2.4h-2.4" />
                </svg>
                {t('balance.refresh')}
              </button>
            </section>
          ) : null}

          <section className="dsh-costpanel-section">
            <div className="dsh-costpanel-section-heading">
              <h2>{t('table.title')}</h2>
              <p>{t('table.hint')}</p>
            </div>
            <div className="dsh-costpanel-table-wrap">
              <table className="dsh-costpanel-table">
                <thead>
                  <tr>
                    <th>{t('table.period')}</th>
                    <th>{t('table.input')}</th>
                    <th>{t('table.cache')}</th>
                    <th>{t('table.output')}</th>
                    <th>{t('table.reasoning')}</th>
                    <th>{t('table.calls')}</th>
                    <th>{t('table.cost')}</th>
                  </tr>
                </thead>
                <tbody>
                  {(['today', 'month', 'total'] as const).map((period) => {
                    const day = state![period]
                    return (
                      <tr key={period}>
                        <th scope="row">{t(`table.${period}`)}</th>
                        <td>{fmtTokens(day?.input ?? 0)}</td>
                        <td>{fmtTokens((day?.cacheRead ?? 0) + (day?.cacheWrite ?? 0))}</td>
                        <td>{fmtTokens(day?.output ?? 0)}</td>
                        <td>{fmtTokens(day?.reasoning ?? 0)}</td>
                        <td>{day?.calls ?? 0}</td>
                        <td className="dsh-costpanel-table-cost">{fmtCost(state, day?.cost ?? 0)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="dsh-costpanel-section">
            <div className="dsh-costpanel-section-heading">
              <h2>{t('history.title')}</h2>
              <p>{t('history.hint')}</p>
            </div>
            {state!.history !== undefined && state!.history.length > 0 ? (
              <div className="dsh-costpanel-history">
                {state!.history.slice(-14).reverse().map((day) => (
                  <div key={day.date} className="dsh-costpanel-history-row">
                    <time>{day.date}</time>
                    <span>{t('history.tokens', { tokens: fmtTokens(sumTokens(day)) })}</span>
                    <span>{t('history.calls', { calls: day.calls ?? 0 })}</span>
                    <strong>{fmtCost(state, day.cost)}</strong>
                  </div>
                ))}
              </div>
            ) : (
              <div className="dsh-costpanel-empty">{t('history.empty')}</div>
            )}
          </section>

          {session !== undefined ? (
            <section className="dsh-costpanel-section">
              <div className="dsh-costpanel-section-heading">
                <h2>{t('session.title')}</h2>
                <p>{t('session.hint')}</p>
              </div>
              <div className="dsh-costpanel-session">
                <div><span>{t('session.cost')}</span><strong>{fmtCost(state, session.cost)}</strong></div>
                <div><span>{t('session.tokens')}</span><strong>{fmtTokens(sumTokens(session))}</strong></div>
                <div><span>{t('session.calls')}</span><strong>{session.calls ?? 0}</strong></div>
                <div><span>{t('session.cacheRate')}</span><strong>{((session.cacheRead ?? 0) + (session.cacheWrite ?? 0)) > 0 ? `${Math.round(((session.cacheRead ?? 0) / Math.max(1, (session.input ?? 0) + (session.cacheRead ?? 0))) * 100)}%` : '—'}</strong></div>
              </div>
            </section>
          ) : null}
        </>
      )}
    </div>
  )
}
