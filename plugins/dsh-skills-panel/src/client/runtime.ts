/** Client runtime over the `remote.skillsMcpPanel` Typert service: skill and
 *  MCP server rows with enable/disable toggles. The Typert namespace can mount
 *  after this plugin's apply, so failures are retried every 5s while the
 *  panel stays open; after an MCP toggle the state is re-fetched after a
 *  short delay because the cordis patch watcher applies the new `disabled`
 *  row asynchronously. */

import type { ClientContext } from './contracts.js'

export interface SkillRow {
  name: string
  description: string
  whenToUse: string
  source: string
  provider: string
  modelInvocable: boolean
  userInvocable: boolean
  disabled: boolean
}

export interface McpServerRow {
  id: string
  pluginName: string
  serverName: string
  transport: string
  url: string
  command: string
  disabled: boolean
  managed: boolean
}

export interface WritebackState {
  enabled: boolean
  lastAction: string
  lastSummary: string
  lastAt: string
  runs: number
  failures: number
}

export interface PanelState {
  ok: boolean
  message: string
  skills: SkillRow[]
  mcpServers: McpServerRow[]
  patchPath: string
  writeback: WritebackState
}

export type PanelClientState =
  | { status: 'loading'; error: null; state: null }
  | { status: 'ready'; error: null; state: PanelState }
  | { status: 'error'; error: string; state: PanelState | null }

export interface PanelRuntime {
  source: {
    subscribe(listener: () => void): () => void
    getSnapshot(): PanelClientState
  }
  refresh(): Promise<void>
  setSkillEnabled(name: string, enabled: boolean): Promise<boolean>
  setMcpEnabled(id: string, enabled: boolean): Promise<boolean>
}

interface RemoteEnvelope {
  ok: boolean
  value?: PanelState
  error?: { message?: string }
}

interface SkillsMcpRemote {
  getState(sessionId: string): Promise<RemoteEnvelope | null>
  setSkillEnabled(sessionId: string, name: string, enabled: boolean): Promise<RemoteEnvelope | null>
  setMcpEnabled(sessionId: string, id: string, enabled: boolean): Promise<RemoteEnvelope | null>
}

const log = (...args: unknown[]): void => {
  try {
    console.log('[dsh-skills-panel]', ...args)
  } catch {
    /* noop */
  }
}

// ---- Typert client contribution (pairs with the host ./typert manifest) ----

const passCodec = { parse: (value: unknown): unknown => value }

function parseState(value: unknown): PanelState {
  if (value === null || typeof value !== 'object') {
    throw new Error('skillsMcpPanel state is not an object')
  }
  const raw = value as Record<string, unknown>
  const skills: SkillRow[] = []
  for (const item of Array.isArray(raw.skills) ? raw.skills : []) {
    if (item === null || typeof item !== 'object') continue
    const row = item as Record<string, unknown>
    skills.push({
      name: typeof row.name === 'string' ? row.name : '',
      description: typeof row.description === 'string' ? row.description : '',
      whenToUse: typeof row.whenToUse === 'string' ? row.whenToUse : '',
      source: typeof row.source === 'string' ? row.source : '',
      provider: typeof row.provider === 'string' ? row.provider : '',
      modelInvocable: row.modelInvocable === true,
      userInvocable: row.userInvocable === true,
      disabled: row.disabled === true,
    })
  }
  const mcpServers: McpServerRow[] = []
  for (const item of Array.isArray(raw.mcpServers) ? raw.mcpServers : []) {
    if (item === null || typeof item !== 'object') continue
    const row = item as Record<string, unknown>
    mcpServers.push({
      id: typeof row.id === 'string' ? row.id : '',
      pluginName: typeof row.pluginName === 'string' ? row.pluginName : '',
      serverName: typeof row.serverName === 'string' ? row.serverName : '',
      transport: typeof row.transport === 'string' ? row.transport : '',
      url: typeof row.url === 'string' ? row.url : '',
      command: typeof row.command === 'string' ? row.command : '',
      disabled: row.disabled === true,
      managed: row.managed === true,
    })
  }
  const writebackRaw = raw.writeback
  const writeback: WritebackState = writebackRaw !== null && typeof writebackRaw === 'object'
    ? (() => {
        const row = writebackRaw as Record<string, unknown>
        return {
          enabled: row.enabled === true,
          lastAction: typeof row.lastAction === 'string' ? row.lastAction : 'none',
          lastSummary: typeof row.lastSummary === 'string' ? row.lastSummary : '',
          lastAt: typeof row.lastAt === 'string' ? row.lastAt : '',
          runs: typeof row.runs === 'number' ? row.runs : 0,
          failures: typeof row.failures === 'number' ? row.failures : 0,
        }
      })()
    : { enabled: false, lastAction: 'none', lastSummary: '', lastAt: '', runs: 0, failures: 0 }
  return {
    ok: raw.ok === true,
    message: typeof raw.message === 'string' ? raw.message : '',
    skills,
    mcpServers,
    patchPath: typeof raw.patchPath === 'string' ? raw.patchPath : '',
    writeback,
  }
}

const CONTRIBUTION = {
  package: '@dsh-external/dsh-skills-panel',
  descriptors: [
    {
      id: '@dsh-external/dsh-skills-panel#skillsMcpPanel/getState',
      service: 'skillsMcpPanel',
      namespace: 'skillsMcpPanel',
      method: 'getState',
      invocation: { kind: 'direct' },
      parameters: [
        { name: 'sessionId', wire: 'sessionId', source: 'json', codec: { mode: 'strict', typeSymbol: 'dsh-skills-panel#String', schema: passCodec } },
      ],
      result: { mode: 'strict', typeSymbol: 'dsh-skills-panel#PanelState', schema: { parse: parseState } },
    },
    {
      id: '@dsh-external/dsh-skills-panel#skillsMcpPanel/setSkillEnabled',
      service: 'skillsMcpPanel',
      namespace: 'skillsMcpPanel',
      method: 'setSkillEnabled',
      invocation: { kind: 'direct' },
      parameters: [
        { name: 'sessionId', wire: 'sessionId', source: 'json', codec: { mode: 'strict', typeSymbol: 'dsh-skills-panel#String', schema: passCodec } },
        { name: 'name', wire: 'name', source: 'json', codec: { mode: 'strict', typeSymbol: 'dsh-skills-panel#String', schema: passCodec } },
        { name: 'enabled', wire: 'enabled', source: 'json', codec: { mode: 'strict', typeSymbol: 'dsh-skills-panel#Boolean', schema: passCodec } },
      ],
      result: { mode: 'strict', typeSymbol: 'dsh-skills-panel#PanelState', schema: { parse: parseState } },
    },
    {
      id: '@dsh-external/dsh-skills-panel#skillsMcpPanel/setMcpEnabled',
      service: 'skillsMcpPanel',
      namespace: 'skillsMcpPanel',
      method: 'setMcpEnabled',
      invocation: { kind: 'direct' },
      parameters: [
        { name: 'sessionId', wire: 'sessionId', source: 'json', codec: { mode: 'strict', typeSymbol: 'dsh-skills-panel#String', schema: passCodec } },
        { name: 'id', wire: 'id', source: 'json', codec: { mode: 'strict', typeSymbol: 'dsh-skills-panel#String', schema: passCodec } },
        { name: 'enabled', wire: 'enabled', source: 'json', codec: { mode: 'strict', typeSymbol: 'dsh-skills-panel#Boolean', schema: passCodec } },
      ],
      result: { mode: 'strict', typeSymbol: 'dsh-skills-panel#PanelState', schema: { parse: parseState } },
    },
  ],
}

const RETRY_DELAY_MS = 5_000
const MCP_APPLY_DELAY_MS = 1_200

export function createPanelRuntime(ctx: ClientContext): PanelRuntime {
  const currentSessionId = (): string => ctx.sessions.current ?? ''
  let snapshot: PanelClientState = { status: 'loading', error: null, state: null }
  const listeners = new Set<() => void>()
  let reloading = false
  let retryTimer: ReturnType<typeof setTimeout> | undefined
  let mounted = false

  const emit = (next: PanelClientState): void => {
    snapshot = next
    for (const listener of [...listeners]) listener()
  }

  const getRemote = (): SkillsMcpRemote | undefined => {
    if (typeof ctx.get !== 'function') {
      log('ctx.get is missing from the client context')
      return undefined
    }
    try {
      const service = ctx.get('remote.skillsMcpPanel')
      if (service === undefined || service === null) {
        log('remote.skillsMcpPanel service not registered yet')
        return undefined
      }
      return service as SkillsMcpRemote
    } catch (error) {
      log('ctx.get("remote.skillsMcpPanel") threw:', error)
      return undefined
    }
  }

  const unwrap = (result: RemoteEnvelope | null): PanelState | null => {
    // The Typert gateway wraps every business result in {ok, value|error}.
    if (result === null || typeof result !== 'object' || result.ok !== true) {
      throw new Error(result?.error?.message ?? 'skillsMcpPanel call failed')
    }
    return result.value ?? null
  }

  const call = async (): Promise<PanelState | null> => {
    const remote = getRemote()
    if (remote === undefined) throw new Error('remote.skillsMcpPanel unavailable (host not loaded)')
    const result = await remote.getState(currentSessionId())
    log('getState result:', result)
    return unwrap(result)
  }

  const scheduleRetry = (): void => {
    if (retryTimer !== undefined) return
    retryTimer = setTimeout(() => {
      retryTimer = undefined
      void reload()
    }, RETRY_DELAY_MS)
  }

  const reload = async (): Promise<void> => {
    if (reloading) return
    reloading = true
    const prev = snapshot
    try {
      const state = await call()
      if (state !== null) emit({ status: 'ready', error: null, state })
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      log('reload failed:', message)
      emit({ status: 'error', error: message, state: prev.state })
      scheduleRetry()
    } finally {
      reloading = false
    }
  }

  const toggle = async (
    method: 'setSkillEnabled' | 'setMcpEnabled',
    key: string,
    enabled: boolean,
  ): Promise<boolean> => {
    try {
      const remote = getRemote()
      if (remote === undefined) throw new Error('remote.skillsMcpPanel unavailable (host not loaded)')
      const result = await remote[method](currentSessionId(), key, enabled)
      log(`${method} result:`, result)
      const state = unwrap(result)
      if (state !== null) emit({ status: 'ready', error: null, state })
      if (method === 'setMcpEnabled') {
        // The patch watcher reloads the entry asynchronously; re-read the
        // runtime entry states after the reload settles.
        setTimeout(() => {
          void reload()
        }, MCP_APPLY_DELAY_MS)
      }
      return true
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      log(`${method} failed:`, message)
      emit({ status: 'error', error: message, state: snapshot.state })
      scheduleRetry()
      return false
    }
  }

  const mount = async (): Promise<void> => {
    if (mounted) return
    mounted = true
    try {
      await ctx.remote.$mount(CONTRIBUTION)
    } catch (error) {
      log('remote.$mount failed:', error)
      mounted = false
      scheduleRetry()
    }
  }

  void mount()

  return {
    source: {
      subscribe: (listener) => {
        listeners.add(listener)
        return () => { listeners.delete(listener) }
      },
      getSnapshot: () => snapshot,
    },
    refresh: reload,
    setSkillEnabled: (name, enabled) => toggle('setSkillEnabled', name, enabled),
    setMcpEnabled: (id, enabled) => toggle('setMcpEnabled', id, enabled),
  }
}
