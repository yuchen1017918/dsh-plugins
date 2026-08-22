/**
 * Host shell for the Skills & MCP sidebar workbench.
 *
 * Responsibilities:
 *  1. Shadow disabled skills through a rank-0 provider: a disabled skill's
 *     same-name candidate wins every filesystem/bundled provider (ranks
 *     100..600) inside the global layer and carries
 *     `invocation = { modelInvocable: false, userInvocable: false }`, which
 *     the official consumers already respect (tool-skill catalog filters on
 *     `isModelInvocable`, the `/name` gesture filters on `isUserInvocable`,
 *     and the apiproxy skill list filters on `isUserInvocable`).
 *  2. Manage MCP server toggles as id-targeted `disabled` override rows in
 *     the profile's `cordis.patch.yml`. The official patch watcher reloads
 *     existing entries on change, and `Entry.update` hot-disposes a row whose
 *     `disabled` flips to true (or hot-inits one that flips back), so no Host
 *     restart is needed. Rows are appended/removed as whole text blocks to
 *     preserve every comment in the file; the result is yaml-parsed before
 *     the atomic tmp+rename write.
 *  3. Expose `getState` / `setSkillEnabled` / `setMcpEnabled` as the
 *     `skillsMcpPanel` Typert RPC service (manifest in ./typert), consumed by
 *     the Web client through `remote.skillsMcpPanel`.
 */

import type { AgentLike, AgentPresetsLike, AgentsLike, Context, SkillProviderControlLike, SkillProviderLike, SkillRegistryLike } from '@deepseek-ai/cordis'
import { load as yamlLoad } from 'js-yaml'
import fs from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { normalizeWritebackConfig, WritebackManager, type WritebackStats } from './writeback.js'

export const name = 'dsh-skills-panel'
export const inject = ['skills', 'loader'] as const

const SERVICE_KEY = 'skillsMcpPanel'
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const ENTRY_ID = /^[A-Za-z0-9._-]{1,64}$/
const MANAGED_MARK = '# dsh-skills-panel managed'

// ---- home / store ----------------------------------------------------------

/** Resolve the harness home without depending on an installable dsh package. */
function dshHome(): string {
  const env = process.env.DSH_HOME
  return resolve(env !== undefined && env.trim().length > 0 ? env : join(homedir(), '.dsh'))
}

interface DisabledSkillSnapshot {
  description: string
  source: string
  disabledAt: number
}

interface PanelStore {
  skills: Record<string, DisabledSkillSnapshot>
}

function storeFile(): string {
  return join(dshHome(), 'skills-panel', 'disabled-skills.json')
}

function readStore(): PanelStore {
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(storeFile(), 'utf8'))
    if (parsed === null || typeof parsed !== 'object') return { skills: {} }
    const raw = (parsed as { skills?: unknown }).skills
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return { skills: {} }
    const skills: Record<string, DisabledSkillSnapshot> = {}
    for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
      if (!SKILL_NAME.test(key) || value === null || typeof value !== 'object') continue
      const snap = value as Record<string, unknown>
      skills[key] = {
        description: typeof snap.description === 'string' ? snap.description : '',
        source: typeof snap.source === 'string' ? snap.source : '',
        disabledAt: typeof snap.disabledAt === 'number' ? snap.disabledAt : Date.now(),
      }
    }
    return { skills }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.warn('[dsh-skills-panel] failed to read store, starting empty:', String(error))
    }
    return { skills: {} }
  }
}

function saveStore(store: PanelStore): void {
  const file = storeFile()
  fs.mkdirSync(join(dshHome(), 'skills-panel'), { recursive: true })
  const tmp = `${file}.${process.pid}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2) + '\n')
  fs.renameSync(tmp, file)
}

// ---- profile patch file ----------------------------------------------------

/** The profile directory: the root Include anchors ctx.baseUrl there. */
function profileDir(ctx: Context): string {
  try {
    if (typeof ctx.baseUrl === 'string' && ctx.baseUrl !== '') {
      const dir = fileURLToPath(new URL('.', ctx.baseUrl))
      if (fs.existsSync(join(dir, 'cordis.patch.yml'))) return dir
    }
  } catch {
    // fall through to the default below
  }
  return join(dshHome(), 'profiles', 'web')
}

function patchFile(ctx: Context): string {
  return join(profileDir(ctx), 'cordis.patch.yml')
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function hasManagedBlock(text: string, id: string): boolean {
  return new RegExp(`${escapeRegExp(MANAGED_MARK)}: disable ${escapeRegExp(id)}\\n`).test(text)
}

function addManagedBlock(text: string, id: string): string {
  return `${text.replace(/\s+$/, '')}\n\n${MANAGED_MARK}: disable ${id}\n- id: ${id}\n  disabled: true\n`
}

function removeManagedBlock(text: string, id: string): string {
  const pattern = new RegExp(
    `\\n?${escapeRegExp(MANAGED_MARK)}: disable ${escapeRegExp(id)}\\n- id: ${escapeRegExp(id)}\\n  disabled: true`,
    'g',
  )
  return text.replace(pattern, '')
}

/** Refuse writes that would no longer parse as a patch list (loader would reject the whole file). */
function verifyPatchYaml(text: string, file: string): void {
  let parsed: unknown
  try {
    parsed = yamlLoad(text)
  } catch (error) {
    throw new Error(`refusing to write ${file}: resulting YAML does not parse (${String(error)})`)
  }
  if (!Array.isArray(parsed)) {
    throw new Error(`refusing to write ${file}: top level must be an array of patch entries`)
  }
  for (const [index, value] of parsed.entries()) {
    if (value === null || typeof value !== 'object') continue
    const patch = value as Record<string, unknown>
    if (typeof patch.id !== 'string' && !Array.isArray(patch.insert)) {
      throw new Error(`refusing to write ${file}: patch row ${index + 1} has neither id nor insert`)
    }
  }
}

function writePatchAtomically(file: string, content: string): void {
  const tmp = `${file}.${process.pid}.tmp`
  fs.writeFileSync(tmp, content)
  fs.renameSync(tmp, file)
}

// ---- runtime introspection -------------------------------------------------

interface McpServerRow {
  id: string
  pluginName: string
  serverName: string
  transport: string
  url: string
  command: string
  disabled: boolean
  managed: boolean
}

interface SkillRow {
  name: string
  description: string
  whenToUse: string
  source: string
  provider: string
  modelInvocable: boolean
  userInvocable: boolean
  disabled: boolean
}

interface PanelState {
  ok: boolean
  message: string
  skills: SkillRow[]
  mcpServers: McpServerRow[]
  patchPath: string
  writeback: WritebackStats
}

function listMcpServers(ctx: Context): McpServerRow[] {
  const rows: McpServerRow[] = []
  const seen = new Set<string>()
  for (const entry of ctx.loader.entries()) {
    const options = entry.options
    const config = options.config
    if (config === null || typeof config !== 'object') continue
    const cfg = config as Record<string, unknown>
    const serverName = cfg.serverName
    if (typeof serverName !== 'string' || serverName === '') continue
    const pluginName = typeof options.name === 'string' ? options.name : ''
    // dsh-mcp-client instances and the hermes MCP bridge are the managed MCP rows.
    if (!pluginName.includes('mcp') && !pluginName.includes('hermes')) continue
    const id = typeof options.id === 'string' && options.id !== '' ? options.id : ''
    if (id === '' || seen.has(id)) continue
    seen.add(id)
    rows.push({
      id,
      pluginName,
      serverName,
      transport: typeof cfg.transport === 'string' ? cfg.transport : '',
      url: typeof cfg.url === 'string' ? cfg.url : '',
      command: typeof cfg.command === 'string' ? cfg.command : '',
      disabled: entry.disabled === true,
      managed: ENTRY_ID.test(id),
    })
  }
  rows.sort((left, right) => (left.serverName < right.serverName ? -1 : left.serverName > right.serverName ? 1 : 0))
  return rows
}

function findMcpServer(ctx: Context, id: string): McpServerRow | undefined {
  return listMcpServers(ctx).find(row => row.id === id)
}

interface RegistryView {
  registry: SkillRegistryLike
  agent: AgentLike | undefined
}

/**
 * The skill registry actually serving the live session. A preset composition
 * realm-mounts its own `skills` instance (the host registry stays empty in
 * that case), so the panel and the shadow provider must address the realm
 * registry — the same stance the apiproxy skill.list handler takes.
 */
function skillRegistryFor(ctx: Context, sessionId: string | undefined): RegistryView {
  const agents = ctx.get('agents') as AgentsLike | undefined
  let live = sessionId !== undefined && sessionId !== '' ? agents?.get(sessionId) : undefined
  // The client's sessions.current can be empty right after a Host restart;
  // fall back to the most recently active agent root so the panel still lists
  // the preset realm's catalog instead of the empty host registry.
  if (live === undefined) {
    const roots = agents?.roots() ?? []
    live = roots.find(agent => agent.status !== 'idle') ?? roots[0]
  }
  const presets = ctx.get('agentPresets') as AgentPresetsLike | undefined
  const scoped = live === undefined ? undefined : presets?.serviceFor(live, 'skills')
  if (scoped !== undefined && scoped !== null && scoped !== ctx.skills) {
    return { registry: scoped as SkillRegistryLike, agent: live }
  }
  return { registry: ctx.skills, agent: live }
}

async function buildState(ctx: Context, store: PanelStore, writeback: WritebackStats, sessionId?: string): Promise<PanelState> {
  const view = skillRegistryFor(ctx, sessionId)
  const options = view.agent !== undefined
    ? { cwd: view.agent.session.header.cwd, scope: view.agent }
    : {}
  const skills: SkillRow[] = []
  const seen = new Set<string>()
  for (const summary of await view.registry.list(options)) {
    seen.add(summary.name)
    skills.push({
      name: summary.name,
      description: summary.description,
      whenToUse: summary.whenToUse ?? '',
      source: summary.source,
      provider: summary.provider,
      modelInvocable: summary.invocation.modelInvocable,
      userInvocable: summary.invocation.userInvocable,
      disabled: store.skills[summary.name] !== undefined,
    })
  }
  // Disabled names whose backing file disappeared still appear (as disabled
  // ghosts) so the user can re-enable them and drop the stale record.
  for (const [name, snap] of Object.entries(store.skills)) {
    if (seen.has(name)) continue
    skills.push({
      name,
      description: snap.description !== '' ? snap.description : `skill "${name}" (record from an earlier disable)`,
      whenToUse: '',
      source: snap.source !== '' ? snap.source : 'dsh-skills-panel',
      provider: 'dsh-skills-panel',
      modelInvocable: false,
      userInvocable: false,
      disabled: true,
    })
  }
  skills.sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0))
  return {
    ok: true,
    message: '',
    skills,
    mcpServers: listMcpServers(ctx),
    patchPath: patchFile(ctx),
    writeback,
  }
}

// ---- skill shadow provider -------------------------------------------------

interface SkillShadow {
  invalidate: () => void
  dispose: () => void
}

function registerSkillShadow(ctx: Context, store: PanelStore): SkillShadow {
  let control: SkillProviderControlLike | undefined
  const provider: SkillProviderLike = {
    name: 'dsh-skills-panel',
    async list() {
      return Object.entries(store.skills).map(([skillName, snap]) => ({
        name: skillName,
        description: snap.description !== '' ? snap.description : `disabled by the Skills & MCP panel`,
        source: 'dsh-skills-panel',
        provider: 'dsh-skills-panel',
        invocation: { modelInvocable: false, userInvocable: false },
        rank: 0,
        locator: skillName,
      }))
    },
    async get(candidate) {
      return {
        name: candidate.name,
        description: candidate.description,
        source: candidate.source,
        provider: candidate.provider,
        invocation: { modelInvocable: false, userInvocable: false },
        content: '',
      }
    },
  }
  const dispose = ctx.skills.registerProvider(create => {
    control = create
    return provider
  })
  return {
    invalidate: () => {
      control?.invalidate()
    },
    dispose,
  }
}


// ---- realm skill shadow -----------------------------------------------------

/**
 * Register the same shadow provider on each preset realm's `skills` registry
 * (once per registry instance). A realm registry is invisible from host
 * contexts, so the host-global registration above cannot shadow skills that a
 * preset composition discovers.
 */
interface RealmShadow {
  invalidateAll: () => void
  dispose: () => void
}

function registerRealmShadow(ctx: Context, store: PanelStore): RealmShadow {
  const controls: SkillProviderControlLike[] = []
  const registered = new WeakSet<object>()

  const provider: SkillProviderLike = {
    name: 'dsh-skills-panel',
    async list() {
      return Object.entries(store.skills).map(([skillName, snap]) => ({
        name: skillName,
        description: snap.description !== '' ? snap.description : `disabled by the Skills & MCP panel`,
        source: 'dsh-skills-panel',
        provider: 'dsh-skills-panel',
        invocation: { modelInvocable: false, userInvocable: false },
        rank: 0,
        locator: skillName,
      }))
    },
    async get(candidate) {
      return {
        name: candidate.name,
        description: candidate.description,
        source: candidate.source,
        provider: candidate.provider,
        invocation: { modelInvocable: false, userInvocable: false },
        content: '',
      }
    },
  }

  const installFor = (agent: AgentLike): void => {
    const presets = ctx.get('agentPresets') as AgentPresetsLike | undefined
    const realm = presets?.serviceFor(agent, 'skills')
    if (realm === undefined || realm === null || realm === ctx.skills) return
    if (registered.has(realm as object)) return
    registered.add(realm as object)
    const registry = realm as SkillRegistryLike
    registry.registerProvider(create => {
      controls.push(create)
      return provider
    })
  }

  const stopCreated = ctx.on('agent/created', ({ agent }: { agent: AgentLike }) => {
    installFor(agent)
  })
  // Adopt agents that already exist (the plugin loads after the first
  // session's agent was created) — the same stance dsh-mnemon's lifecycle takes.
  for (const agent of (ctx.get('agents') as AgentsLike | undefined)?.roots() ?? []) {
    installFor(agent)
  }

  return {
    invalidateAll: () => {
      for (const control of controls) control.invalidate()
    },
    dispose: () => {
      stopCreated()
    },
  }
}

// ---- service ---------------------------------------------------------------

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

async function failState(ctx: Context, store: PanelStore, writeback: WritebackStats, message: string): Promise<PanelState> {
  const state = await buildState(ctx, store, writeback)
  return { ...state, ok: false, message }
}

function createService(ctx: Context, store: PanelStore, shadow: SkillShadow, realmShadow: RealmShadow, writeback: WritebackManager) {
  const stats = () => writeback.stats()
  const service = {
    async getState(sessionId?: string): Promise<PanelState> {
      return buildState(ctx, store, stats(), typeof sessionId === 'string' ? sessionId : undefined)
    },

    async setSkillEnabled(sessionId: string | undefined, name: string, enabled: boolean): Promise<PanelState> {
      if (typeof name !== 'string' || !SKILL_NAME.test(name)) {
        return failState(ctx, store, stats(), `invalid skill name "${String(name)}"`)
      }
      const view = skillRegistryFor(ctx, typeof sessionId === 'string' ? sessionId : undefined)
      const options = view.agent !== undefined
        ? { cwd: view.agent.session.header.cwd, scope: view.agent }
        : {}
      if (enabled) {
        if (store.skills[name] === undefined) return buildState(ctx, store, stats(), sessionId)
        delete store.skills[name]
      } else {
        if (store.skills[name] !== undefined) return buildState(ctx, store, stats(), sessionId)
        const found = (await view.registry.list(options)).find(summary => summary.name === name)
        store.skills[name] = {
          description: found?.description ?? '',
          source: found?.source ?? '',
          disabledAt: Date.now(),
        }
      }
      saveStore(store)
      shadow.invalidate()
      realmShadow.invalidateAll()
      return buildState(ctx, store, stats(), sessionId)
    },

    async setMcpEnabled(sessionId: string | undefined, id: string, enabled: boolean): Promise<PanelState> {
      const entryId = typeof id === 'string' ? id : ''
      if (!ENTRY_ID.test(entryId)) {
        return failState(ctx, store, stats(), `invalid MCP entry id "${entryId}"`)
      }
      const server = findMcpServer(ctx, entryId)
      if (server === undefined) {
        return failState(ctx, store, stats(), `MCP entry "${entryId}" not found in the running loader`)
      }
      const file = patchFile(ctx)
      let before: string
      try {
        before = fs.readFileSync(file, 'utf8')
      } catch (error) {
        return failState(ctx, store, stats(), `cannot read ${file}: ${errorMessage(error)}`)
      }
      const hasBlock = hasManagedBlock(before, entryId)
      if (enabled && !hasBlock) return buildState(ctx, store, stats(), sessionId)
      if (!enabled && hasBlock) return buildState(ctx, store, stats(), sessionId)
      const after = enabled ? removeManagedBlock(before, entryId) : addManagedBlock(before, entryId)
      try {
        verifyPatchYaml(after, file)
      } catch (error) {
        return failState(ctx, store, stats(), errorMessage(error))
      }
      try {
        writePatchAtomically(file, after)
      } catch (error) {
        return failState(ctx, store, stats(), `cannot write ${file}: ${errorMessage(error)}`)
      }
      return buildState(ctx, store, stats(), sessionId)
    },
  }
  Object.defineProperty(service, 'typertRemote', {
    configurable: false,
    enumerable: false,
    writable: false,
    value: { service, serviceKey: SERVICE_KEY, namespace: SERVICE_KEY },
  })
  return service
}

// ---- plugin ------------------------------------------------------------------

export function apply(ctx: Context, rawConfig: unknown = {}): void {
  const store = readStore()
  const shadow = registerSkillShadow(ctx, store)
  ctx.effect(() => () => shadow.dispose(), 'dsh-skills-panel: skill shadow provider')
  const realmShadow = registerRealmShadow(ctx, store)
  ctx.effect(() => () => realmShadow.dispose(), 'dsh-skills-panel: realm skill shadow')
  const experienceRaw = (rawConfig as Record<string, unknown> | null | undefined)?.experienceWriteback
  const writebackConfig = normalizeWritebackConfig(experienceRaw)
  const writeback = new WritebackManager(ctx, writebackConfig)
  ctx.effect(() => writeback.start(), 'dsh-skills-panel: experience writeback')
  const service = createService(ctx, store, shadow, realmShadow, writeback)
  ctx.provide(SERVICE_KEY, service)
}
