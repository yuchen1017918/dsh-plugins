/** Peak-hour gate modal dialogs: a promise-backed controller plus the
 *  body-level React overlay. Four stages share one view:
 *  - peak            「是否在峰时对话」 (decision)
 *  - budget          「输入峰时预算」 (number input)
 *  - continue        「是否继续对话」 (decision, budget exceeded)
 *  - continue-budget 「输入新预算」 (number input, prefilled)
 *  Esc resolves cancel / null; Enter confirms the primary action. */

import { useEffect, useRef, useState } from 'react'
import { useSyncExternalStore } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { Translate } from './contracts.js'
import { formatDisplay, parseBudgetAmount } from './peak-budget.js'

export type DialogStage = 'peak' | 'budget' | 'continue' | 'continue-budget'
export type DialogDecision = 'proceed' | 'cancel'

/** Everything the view needs; numbers are already display currency. */
export interface DialogParams {
  readonly stage: DialogStage
  readonly sessionId: string
  /** Beijing-time peak ranges (peak stage only). */
  readonly peakLabel: string
  /** Current budget amount (continue stages only, 0 otherwise). */
  readonly budget: number
  /** Amount spent since the budget was set (continue stages only). */
  readonly spent: number
  readonly symbol: string
  readonly decimals: number
  /** Prefilled input value (continue-budget stage only). */
  readonly prefill: number
}

export type DialogResult = DialogDecision | number | null

interface PendingRequest {
  readonly info: DialogParams
  readonly resolve: (result: DialogResult) => void
}

const isBudgetStage = (stage: DialogStage): boolean => stage === 'budget' || stage === 'continue-budget'

/** Promise-backed modal host; one dialog open at a time. */
export class PeakDialogController {
  private pending: PendingRequest | null = null
  private readonly listeners = new Set<() => void>()
  private translate: Translate = ((key: never) => key) as unknown as Translate
  private root: Root | undefined
  private host: HTMLDivElement | undefined
  private disposed = false

  getSnapshot = (): DialogParams | null => this.pending?.info ?? null

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  /** Whether a dialog is open, optionally for one session. */
  isOpen(sessionId?: string): boolean {
    if (this.pending === null) return false
    if (sessionId === undefined) return true
    return this.pending.info.sessionId === sessionId
  }

  /** Bind the translator and install the lazy body-level host. Returns the disposer. */
  attach(t: Translate): () => void {
    this.translate = t
    this.disposed = false
    return () => {
      this.disposed = true
      this.pending = null
      this.root?.unmount()
      this.root = undefined
      this.host?.remove()
      this.host = undefined
      this.emit()
    }
  }

  /** Open a decision dialog (peak / continue stages). */
  askDecision(info: DialogParams): Promise<DialogDecision> {
    return this.open(info) as Promise<DialogDecision>
  }

  /** Open a budget-input dialog (budget / continue-budget stages). */
  askBudget(info: DialogParams): Promise<number | null> {
    return this.open(info) as Promise<number | null>
  }

  /** Called by the view buttons. */
  resolve(result: DialogResult): void {
    const request = this.pending
    this.pending = null
    this.emit()
    request?.resolve(result)
  }

  private open(info: DialogParams): Promise<DialogResult> {
    if (this.disposed || this.pending !== null) {
      return Promise.reject(new Error('dsh-cost-panel: peak dialog busy or disposed'))
    }
    const promise = new Promise<DialogResult>((resolve) => {
      this.pending = { info, resolve }
    })
    this.emit()
    this.ensureMounted()
    return promise
  }

  private ensureMounted(): void {
    if (this.disposed) return
    if (this.host === undefined || !this.host.isConnected) {
      this.host = document.createElement('div')
      this.host.dataset.dshCostPanelDialogHost = ''
      document.body.append(this.host)
      this.root = createRoot(this.host)
    }
    const controller = this
    const t = this.translate
    this.root?.render(<PeakDialogHost controller={controller} t={t} />)
  }

  private emit(): void {
    for (const listener of [...this.listeners]) listener()
  }
}

interface PeakDialogHostProps {
  readonly controller: PeakDialogController
  readonly t: Translate
}

function PeakDialogHost({ controller, t }: PeakDialogHostProps): JSX.Element | null {
  const params = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot)
  if (params === null) return null
  return <PeakDialogView params={params} t={t} onResolve={(result) => { controller.resolve(result) }} />
}

interface PeakDialogViewProps {
  readonly params: DialogParams
  readonly t: Translate
  readonly onResolve: (result: DialogResult) => void
}

function PeakDialogView({ params, t, onResolve }: PeakDialogViewProps): JSX.Element {
  const { stage, symbol, decimals } = params
  const budgetStage = isBudgetStage(stage)
  const initialValue = params.prefill > 0 ? String(params.prefill) : ''
  const [value, setValue] = useState(initialValue)
  const [invalid, setInvalid] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const primaryRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    (budgetStage ? inputRef : primaryRef).current?.focus()
  }, [budgetStage, stage])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        onResolve(budgetStage ? null : 'cancel')
      }
    }
    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('keydown', onKeyDown, true)
    }
  }, [budgetStage, onResolve])

  const submitBudget = (): void => {
    const amount = parseBudgetAmount(value)
    if (amount === null) {
      setInvalid(true)
      inputRef.current?.focus()
      return
    }
    onResolve(amount)
  }

  const fmt = (amount: number): string => formatDisplay(amount, symbol, decimals)

  let title: string
  let body: string
  if (stage === 'peak') {
    title = t('dialog.peakTitle')
    body = t('dialog.peakBody', { peak: params.peakLabel })
  } else if (stage === 'continue') {
    title = t('dialog.continueTitle')
    body = t('dialog.continueBody', { spent: fmt(params.spent), budget: fmt(params.budget) })
  } else if (stage === 'budget') {
    title = t('dialog.budgetTitle')
    body = t('dialog.budgetBody', { symbol })
  } else {
    title = t('dialog.continueBudgetTitle')
    body = t('dialog.continueBudgetBody', { symbol })
  }

  return (
    <div className="dsh-costpanel-modal" role="dialog" aria-modal="true" aria-label={title}>
      <div className="dsh-costpanel-modal-card">
        <h2 className="dsh-costpanel-modal-title">{title}</h2>
        <p className="dsh-costpanel-modal-body">{body}</p>
        {budgetStage ? (
          <input
            ref={inputRef}
            className="dsh-costpanel-modal-input"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={value}
            placeholder={`0.00`}
            aria-invalid={invalid || undefined}
            onChange={(event) => {
              setValue(event.target.value)
              setInvalid(false)
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                submitBudget()
              }
            }}
          />
        ) : null}
        {invalid ? <p className="dsh-costpanel-modal-error">{t('dialog.invalidAmount')}</p> : null}
        <div className="dsh-costpanel-modal-actions">
          {budgetStage ? (
            <>
              <button
                type="button"
                className="dsh-costpanel-button dsh-costpanel-button--ghost"
                onClick={() => { onResolve(null) }}
              >
                {t('dialog.budgetCancel')}
              </button>
              <button
                ref={primaryRef}
                type="button"
                className="dsh-costpanel-button dsh-costpanel-button--primary"
                onClick={submitBudget}
              >
                {stage === 'continue-budget' ? t('dialog.continueBudgetConfirm') : t('dialog.budgetConfirm')}
              </button>
            </>
          ) : stage === 'peak' ? (
            <>
              <button
                type="button"
                className="dsh-costpanel-button dsh-costpanel-button--ghost"
                onClick={() => { onResolve('cancel') }}
              >
                {t('dialog.peakNo')}
              </button>
              <button
                ref={primaryRef}
                type="button"
                className="dsh-costpanel-button dsh-costpanel-button--primary"
                onClick={() => { onResolve('proceed') }}
              >
                {t('dialog.peakYes')}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="dsh-costpanel-button dsh-costpanel-button--ghost"
                onClick={() => { onResolve('cancel') }}
              >
                {t('dialog.continueNo')}
              </button>
              <button
                ref={primaryRef}
                type="button"
                className="dsh-costpanel-button dsh-costpanel-button--primary"
                onClick={() => { onResolve('proceed') }}
              >
                {t('dialog.continueYes')}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
