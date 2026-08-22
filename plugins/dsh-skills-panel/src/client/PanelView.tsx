/** Fullscreen Skills & MCP view: two lists with enable/disable switches.
 *  Skill rows toggle through a rank-0 registry shadow; MCP rows toggle the
 *  profile's cordis.patch.yml `disabled` override rows (hot-applied by the
 *  official patch watcher). All colors come from --dsw-* theme tokens. */

import { useState } from 'react'
import type { PanelViewProps, Translate } from './contracts.js'
import type { McpServerRow, SkillRow } from './runtime.js'

interface SwitchProps {
  readonly t: Translate
  readonly checked: boolean
  readonly pending: boolean
  readonly label: string
  readonly onToggle: () => void
}

function Switch({ t, checked, pending, label, onToggle }: SwitchProps): JSX.Element {
  const cls = ['dsh-skillspanel-switch']
  if (checked) cls.push('is-on')
  if (pending) cls.push('is-pending')
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={pending ? t('row.applying') : label}
      className={cls.join(' ')}
      disabled={pending}
      onClick={onToggle}
    >
      <span className="dsh-skillspanel-switch-knob" />
    </button>
  )
}

interface SkillRowItemProps {
  readonly t: Translate
  readonly skill: SkillRow
  readonly pending: boolean
  readonly onToggle: () => void
}

function SkillRowItem({ t, skill, pending, onToggle }: SkillRowItemProps): JSX.Element {
  const cls = ['dsh-skillspanel-row']
  if (skill.disabled) cls.push('is-off')
  if (pending) cls.push('is-pending')
  return (
    <li className={cls.join(' ')}>
      <div className="dsh-skillspanel-row-main">
        <div className="dsh-skillspanel-row-title">
          <code>{skill.name}</code>
          <span className="dsh-skillspanel-badge" title={t('skills.source')}>{skill.source}</span>
        </div>
        <p className="dsh-skillspanel-row-desc">
          {skill.description || t('skills.noDescription')}
        </p>
      </div>
      <Switch
        t={t}
        checked={!skill.disabled}
        pending={pending}
        label={t(skill.disabled ? 'skills.enable' : 'skills.disable', { name: skill.name })}
        onToggle={onToggle}
      />
    </li>
  )
}

interface McpRowItemProps {
  readonly t: Translate
  readonly server: McpServerRow
  readonly pending: boolean
  readonly onToggle: () => void
}

function endpointOf(server: McpServerRow): string {
  if (server.url !== '') return server.url
  if (server.command !== '') return server.command
  return server.transport !== '' ? server.transport : '—'
}

function McpRowItem({ t, server, pending, onToggle }: McpRowItemProps): JSX.Element {
  const cls = ['dsh-skillspanel-row']
  if (server.disabled) cls.push('is-off')
  if (pending) cls.push('is-pending')
  return (
    <li className={cls.join(' ')}>
      <div className="dsh-skillspanel-row-main">
        <div className="dsh-skillspanel-row-title">
          <code>{server.serverName}</code>
          <span className="dsh-skillspanel-badge">{server.transport !== '' ? server.transport : 'mcp'}</span>
          {!server.managed ? <span className="dsh-skillspanel-badge is-warn" title={t('mcp.unmanaged')}>{t('mcp.unmanagedShort')}</span> : null}
        </div>
        <p className="dsh-skillspanel-row-desc" title={`${t('mcp.entryId')}: ${server.id}`}>{endpointOf(server)}</p>
      </div>
      <Switch
        t={t}
        checked={!server.disabled}
        pending={pending}
        label={t(server.disabled ? 'mcp.enable' : 'mcp.disable', { name: server.serverName })}
        onToggle={onToggle}
      />
    </li>
  )
}

function ToggleIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 16 16" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
      <rect x="1.5" y="4.5" width="13" height="7" rx="3.5" />
      <circle cx="11" cy="8" r="2.4" fill="currentColor" stroke="none" />
    </svg>
  )
}

function writebackActionLabel(t: Translate, action: string): string {
  if (action === 'updated') return t('writeback.action.updated')
  if (action === 'skipped') return t('writeback.action.skipped')
  if (action === 'failed') return t('writeback.action.failed')
  return t('writeback.none')
}

export function PanelView({ t, usePanelState, refresh, setSkillEnabled, setMcpEnabled }: PanelViewProps): JSX.Element {
  const snapshot = usePanelState((s) => s)
  const state = snapshot.state
  const [pendingKeys, setPendingKeys] = useState<ReadonlySet<string>>(new Set())

  const toggleSkill = async (skill: SkillRow): Promise<void> => {
    if (pendingKeys.has(`skill:${skill.name}`)) return
    setPendingKeys(new Set(pendingKeys).add(`skill:${skill.name}`))
    await setSkillEnabled(skill.name, skill.disabled)
    setPendingKeys((prev) => {
      const next = new Set(prev)
      next.delete(`skill:${skill.name}`)
      return next
    })
  }

  const toggleMcp = async (server: McpServerRow): Promise<void> => {
    if (pendingKeys.has(`mcp:${server.id}`)) return
    setPendingKeys(new Set(pendingKeys).add(`mcp:${server.id}`))
    await setMcpEnabled(server.id, server.disabled)
    setPendingKeys((prev) => {
      const next = new Set(prev)
      next.delete(`mcp:${server.id}`)
      return next
    })
  }

  return (
    <div className="dsh-skillspanel-shell">
      <header className="dsh-skillspanel-header">
        <div className="dsh-skillspanel-heading">
          <span className="dsh-skillspanel-logo">
            <ToggleIcon />
          </span>
          <div>
            <span className="dsh-skillspanel-kicker">{t('header.eyebrow')}</span>
            <h1>{t('header.title')}</h1>
            <p>{t('header.subtitle')}</p>
          </div>
        </div>
        <div className="dsh-skillspanel-header-actions">
          <button type="button" className="dsh-skillspanel-button dsh-skillspanel-button--ghost" onClick={() => { void refresh() }}>
            <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
              <path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v2.4h-2.4" />
            </svg>
            {t('actions.refresh')}
          </button>
        </div>
      </header>

      {snapshot.status === 'loading' && state === null ? (
        <div className="dsh-skillspanel-centered">
          <span className="dsh-skillspanel-loader">
            <svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
              <path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9" />
            </svg>
          </span>
          <h2>{t('state.loading')}</h2>
        </div>
      ) : snapshot.status === 'error' && state === null ? (
        <div className="dsh-skillspanel-centered">
          <span className="dsh-skillspanel-error-icon">!</span>
          <h2>{t('state.unavailable')}</h2>
          <p>{snapshot.error}</p>
          <button type="button" className="dsh-skillspanel-button dsh-skillspanel-button--primary" onClick={() => { void refresh() }}>
            {t('actions.retry')}
          </button>
        </div>
      ) : (
        <>
          {snapshot.status === 'error' ? <div className="dsh-skillspanel-inline-error">{snapshot.error}</div> : null}

          <section className="dsh-skillspanel-section">
            <div className="dsh-skillspanel-section-heading">
              <div>
                <h2>{t('writeback.title')}</h2>
                <p>{t('writeback.hint')}</p>
              </div>
              <span className={state!.writeback.enabled ? 'dsh-skillspanel-count' : 'dsh-skillspanel-count is-off'}>
                {state!.writeback.enabled ? t('writeback.on') : t('writeback.off')}
              </span>
            </div>
            <div className="dsh-skillspanel-writeback">
              <div className="dsh-skillspanel-writeback-meta">
                <span>{state!.writeback.lastAt !== '' ? state!.writeback.lastAt : '—'}</span>
                <span>{writebackActionLabel(t, state!.writeback.lastAction)}</span>
                <span>{t('writeback.counts', { runs: state!.writeback.runs, failures: state!.writeback.failures })}</span>
              </div>
              {state!.writeback.lastSummary !== '' ? <p className="dsh-skillspanel-writeback-summary">{state!.writeback.lastSummary}</p> : null}
            </div>
          </section>

          <section className="dsh-skillspanel-section">
            <div className="dsh-skillspanel-section-heading">
              <div>
                <h2>{t('skills.title')}</h2>
                <p>{t('skills.hint', { count: state!.skills.length })}</p>
              </div>
              <span className="dsh-skillspanel-count">{state!.skills.filter(skill => skill.disabled).length} / {state!.skills.length}</span>
            </div>
            {state!.skills.length > 0 ? (
              <ul className="dsh-skillspanel-list">
                {state!.skills.map(skill => (
                  <SkillRowItem
                    key={skill.name}
                    t={t}
                    skill={skill}
                    pending={pendingKeys.has(`skill:${skill.name}`)}
                    onToggle={() => { void toggleSkill(skill) }}
                  />
                ))}
              </ul>
            ) : (
              <div className="dsh-skillspanel-empty">{t('skills.empty')}</div>
            )}
          </section>

          <section className="dsh-skillspanel-section">
            <div className="dsh-skillspanel-section-heading">
              <div>
                <h2>{t('mcp.title')}</h2>
                <p>{t('mcp.hint')}</p>
              </div>
              <span className="dsh-skillspanel-count">{state!.mcpServers.filter(server => server.disabled).length} / {state!.mcpServers.length}</span>
            </div>
            {state!.mcpServers.length > 0 ? (
              <ul className="dsh-skillspanel-list">
                {state!.mcpServers.map(server => (
                  <McpRowItem
                    key={server.id}
                    t={t}
                    server={server}
                    pending={pendingKeys.has(`mcp:${server.id}`)}
                    onToggle={() => { void toggleMcp(server) }}
                  />
                ))}
              </ul>
            ) : (
              <div className="dsh-skillspanel-empty">{t('mcp.empty')}</div>
            )}
            <p className="dsh-skillspanel-footnote">{t('mcp.footnote', { path: state!.patchPath })}</p>
          </section>
        </>
      )}
    </div>
  )
}
