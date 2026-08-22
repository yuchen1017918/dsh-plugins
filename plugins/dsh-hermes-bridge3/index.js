/**
 * dsh-hermes-bridge — expose Hermes messaging conversations to a dsh agent.
 *
 * Spawns `hermes mcp serve` (the Hermes agent's own MCP server) over stdio,
 * performs the MCP handshake with a configurable timeout, and registers every
 * advertised tool on `ctx.tools` under `mcp__<serverName>__<rawName>`, the
 * same server-qualified naming dsh's built-in mcp-client uses.
 *
 * Why this plugin exists: Hermes' cold start takes 60–120 s (it initializes
 * its own outbound MCP servers first), which exceeds the 60 s default timeout
 * the stock SDK applies to the initialize handshake. This plugin passes its
 * own per-request timeout to connect() and tools/list, so no dsh source
 * change is required.
 *
 * Namespace plugin: named exports only, no default export.
 *
 * Config (all optional):
 *   serverName          namespace for tool names            (default "hermes")
 *   command             hermes executable                    (default "/home/yuchen_wang/.local/bin/hermes")
 *   args                arguments                            (default ["mcp", "serve"])
 *   startupTimeoutMs    initialize/tools-list timeout        (default 180000)
 *   toolCallTimeoutMs   per tools/call timeout               (default 60000)
 *   allowedTools        raw tool-name allowlist; empty = all (default [])
 *   envAllow            extra env names to forward           (default: see DEFAULT_ENV_ALLOW)
 *   maxResultChars      result-text cap per tool call        (default 4000)
 *   maxDescriptionChars tool-description cap                 (default 1000)
 *   reconnect.enabled   respawn after a lost connection      (default true)
 *   reconnect.maxAttempts  consecutive failures before give-up (default 20)
 *   reconnect.initialDelayMs  first backoff delay             (default 500)
 *   reconnect.maxDelayMs      backoff ceiling                 (default 30000)
 *   debugLog            absolute path for lifecycle diagnostics (default: unset)
 *
 * Security notes: remote MCP tool descriptions are truncated before they
 * reach the model; results are size-capped; the child environment is built
 * from an explicit allowlist (never a denylist); and `allowedTools` gates
 * which remote tools become callable at all.
 *
 * @module dsh-hermes-bridge
 */

import fs from 'node:fs'
import path from 'node:path'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { ListToolsResultSchema } from '@modelcontextprotocol/sdk/types.js'
import { z } from 'zod'

/** Cordis plugin name used by loader diagnostics. */
export const name = 'dsh-hermes-bridge'

/** Services required by this plugin. */
export const inject = ['tools']

/**
 * Explicit env allowlist for the hermes child: only names Hermes needs to
 * locate its state and run. Everything else — credentials, provider keys,
 * `DSH_*`, and unrelated ambient state — is dropped. Add more via the
 * `envAllow` config key.
 */
const DEFAULT_ENV_ALLOW = ['PATH', 'HOME', 'USER', 'SHELL', 'LANG', 'LC_ALL', 'LC_CTYPE', 'TERM', 'TMPDIR', 'TZ', 'XDG_RUNTIME_DIR']

/** Loose result schema for tools/call (validated after transport). */
const RawCallToolResultSchema = z.record(z.string(), z.unknown())

/** Build the child environment from the explicit allowlist only. */
function childEnv(envAllow) {
  const env = {}
  for (const key of [...DEFAULT_ENV_ALLOW, ...envAllow]) {
    if (typeof key !== 'string') continue
    const value = process.env[key]
    if (value !== undefined) env[key] = value
  }
  return env
}

/** Positive finite number or the fallback. */
function positiveNumber(value, fallback) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fallback
}

/** Resolve raw loader config into the effective config with defaults. */
function resolveConfig(raw) {
  const c = raw ?? {}
  const serverName = typeof c.serverName === 'string' && /^[A-Za-z0-9_-]{1,32}$/.test(c.serverName) ? c.serverName : 'hermes'
  const reconnect = c.reconnect ?? {}
  const debugLog = typeof c.debugLog === 'string' && c.debugLog ? c.debugLog : ''
  return {
    serverName,
    command: typeof c.command === 'string' && c.command ? c.command : '/home/yuchen_wang/.local/bin/hermes',
    args: Array.isArray(c.args) ? c.args : ['mcp', 'serve'],
    startupTimeoutMs: positiveNumber(c.startupTimeoutMs, 180_000),
    toolCallTimeoutMs: positiveNumber(c.toolCallTimeoutMs, 60_000),
    maxResultChars: positiveNumber(c.maxResultChars, 4_000),
    maxDescriptionChars: positiveNumber(c.maxDescriptionChars, 1_000),
    allowedTools: Array.isArray(c.allowedTools) ? c.allowedTools.filter(t => typeof t === 'string') : [],
    envAllow: Array.isArray(c.envAllow) ? c.envAllow.filter(k => typeof k === 'string') : [],
    // Diagnostics go nowhere unless an ABSOLUTE path is configured; a
    // relative path could be rewritten by an attacker controlling the cwd.
    debugLog: path.isAbsolute(debugLog) ? debugLog : '',
    reconnect: {
      enabled: reconnect.enabled !== false,
      maxAttempts: positiveNumber(reconnect.maxAttempts, 20),
      initialDelayMs: positiveNumber(reconnect.initialDelayMs, 500),
      maxDelayMs: positiveNumber(reconnect.maxDelayMs, 30_000),
    },
  }
}

/** Debug sink: append a timestamped line to the configured debug file. */
function makeDebug(debugLog) {
  if (!debugLog) return () => {}
  return (message) => {
    try {
      fs.appendFileSync(debugLog, `${new Date().toISOString()} ${message}\n`)
    } catch { /* diagnostics must never break the plugin */ }
  }
}

/**
 * Extract text from an MCP content array: text blocks join with newlines;
 * image/audio/resource blocks become placeholders (matching the harness'
 * lossy Native text projection). The joined text is capped at `maxChars` so a
 * hostile or runaway server cannot inflate the model context without bound.
 */
function extractText(content, toolName, maxChars) {
  const parts = []
  for (const value of content ?? []) {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      parts.push('[unsupported content type: unknown]')
      continue
    }
    switch (value.type) {
      case 'text':
        if (value.text !== undefined) parts.push(value.text)
        break
      case 'image':
        parts.push(`[image: ${value.mimeType ?? 'unknown'}, content discarded]`)
        break
      case 'audio':
        parts.push(`[audio: ${value.mimeType ?? 'unknown'}, content discarded]`)
        break
      case 'resource':
      case 'resource_link':
        parts.push('[resource: content discarded]')
        break
      default:
        parts.push(`[unsupported content type: ${value.type}]`)
    }
  }
  const joined = parts.join('\n') || `(${toolName} returned no text content)`
  if (maxChars > 0 && joined.length > maxChars) {
    return `${joined.slice(0, maxChars)}\n[truncated: ${joined.length - maxChars} more chars]`
  }
  return joined
}

/**
 * Build the dsh `output` contract for one MCP tool: the ToolRuntime requires
 * `{ schema, render }` on every definition. The schema mirrors the harness
 * mcp-client's canonical result (`content` blocks plus optional
 * `structuredContent`), and render projects MCP content blocks to Native
 * text blocks.
 */
function createOutput(rawName, maxChars) {
  return {
    schema: {
      type: 'object',
      properties: {
        content: { type: 'array', items: {} },
        structuredContent: {},
      },
      required: ['content'],
      additionalProperties: false,
    },
    render(_args, value) {
      const content = Array.isArray(value?.content) ? value.content : []
      return [{ type: 'text', text: extractText(content, rawName, maxChars) }]
    },
  }
}

/**
 * Cap a remote tool description before it reaches the model: the description
 * rides from an external process into the prompt, so it is truncated to
 * `maxDescriptionChars` and stripped of control characters.
 */
function sanitizeDescription(description, maxDescriptionChars) {
  const text = typeof description === 'string' ? description : ''
  const clean = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
  return clean.length > maxDescriptionChars ? `${clean.slice(0, maxDescriptionChars)}…` : clean
}

/** Build one dsh tool definition bridging to a raw MCP tool. */
function createDefinition(client, rawName, publicName, tool, opts) {
  return {
    name: publicName,
    description: sanitizeDescription(tool.description, opts.maxDescriptionChars),
    parameters: tool.inputSchema,
    output: createOutput(rawName, opts.maxResultChars),
    execute: async (args, exec) => {
      if (tool.execution?.taskSupport === 'required') {
        throw new Error(`Tool "${rawName}" requires task-based execution, which this bridge does not support`)
      }
      // The agent loop passes JSON.parse(model_arguments): usually an object,
      // but any JSON value when the model misbehaves. An empty object lets the
      // server surface a specific "missing required param" error.
      const argsObj = typeof args === 'object' && args !== null ? args : {}
      const result = await client.request(
        { method: 'tools/call', params: { name: rawName, arguments: argsObj } },
        RawCallToolResultSchema,
        { signal: exec.signal, timeout: opts.toolCallTimeoutMs },
      )
      const content = Array.isArray(result.content) ? result.content : []
      const text = extractText(content, rawName, opts.maxResultChars)
      if (result.isError === true) throw new Error(text)
      return { content, ...(result.structuredContent !== undefined ? { structuredContent: result.structuredContent } : {}) }
    },
  }
}

/**
 * Connect one generation, drain `tools/list` pagination, and register the
 * result under server-qualified public names.
 * @returns Map of public name to unregister disposer.
 */
async function connectAndSync(client, ctx, opts, debug) {
  const transport = new StdioClientTransport({
    command: opts.command,
    args: opts.args,
    env: childEnv(opts.envAllow),
    stderr: 'pipe',
  })
  transport.stderr?.on('data', () => { /* hermes' own MCP noise stays out of dsh logs */ })

  await client.connect(transport, { timeout: opts.startupTimeoutMs })

  const definitions = new Map()
  let cursor
  do {
    const response = await client.request(
      { method: 'tools/list', ...(cursor === undefined ? {} : { params: { cursor } }) },
      ListToolsResultSchema,
      { timeout: opts.startupTimeoutMs },
    )
    for (const tool of response.tools) {
      if (opts.allowedTools.length > 0 && !opts.allowedTools.includes(tool.name)) {
        debug(`skipped tool "${tool.name}" (not in allowedTools)`)
        continue
      }
      const publicName = `mcp__${opts.serverName}__${tool.name}`
      if (definitions.has(publicName)) {
        throw new Error(`server listed tool "${tool.name}" more than once — invalid tool list`)
      }
      definitions.set(publicName, createDefinition(client, tool.name, publicName, tool, opts))
    }
    cursor = response.nextCursor
  } while (cursor)

  const disposers = new Map()
  for (const [publicName, definition] of definitions) {
    disposers.set(publicName, ctx.tools.register(definition))
  }
  return disposers
}

/**
 * Activate the bridge: connect with the configured startup timeout, register
 * the discovered tools, and supervise reconnects until disposal.
 * @param {import('@deepseek-ai/cordis').Context} ctx - plugin context providing the `tools` registry and logger.
 * @param {object} config - raw plugin config; resolved with defaults.
 */
export async function apply(ctx, config) {
  const opts = resolveConfig(config)
  const label = `dsh-hermes-bridge(${opts.serverName})`
  const debug = makeDebug(opts.debugLog)

  let disposed = false
  let client
  let reconnectTimer
  let failedAttempts = 0
  let reconnecting = false
  /** Live tool registrations owned by the current generation. */
  let disposers = new Map()

  debug(`apply: ${JSON.stringify({ command: opts.command, args: opts.args, startupTimeoutMs: opts.startupTimeoutMs })}`)

  const unregisterAll = () => {
    for (const dispose of disposers.values()) dispose()
    disposers = new Map()
  }

  const scheduleReconnect = () => {
    if (disposed || !opts.reconnect.enabled || reconnecting) return
    failedAttempts += 1
    if (failedAttempts > opts.reconnect.maxAttempts) {
      unregisterAll()
      debug(`giving up after ${opts.reconnect.maxAttempts} consecutive failures`)
      ctx.logger.error(`${label}: giving up after ${opts.reconnect.maxAttempts} consecutive failed connections — tools unregistered; reload the plugin or restart the Host to retry`)
      return
    }
    const delayMs = Math.min(opts.reconnect.maxDelayMs, opts.reconnect.initialDelayMs * 2 ** (failedAttempts - 1))
    debug(`reconnect in ${delayMs}ms (attempt ${failedAttempts}/${opts.reconnect.maxAttempts})`)
    ctx.logger.warn(`${label}: connection lost; reconnecting in ${delayMs}ms (attempt ${failedAttempts}/${opts.reconnect.maxAttempts})`)
    reconnecting = true
    reconnectTimer = setTimeout(() => {
      reconnectTimer = undefined
      reconnecting = false
      void connectGeneration()
    }, delayMs)
    reconnectTimer.unref()
  }

  async function connectGeneration() {
    const generation = new Client({ name: 'dsh-hermes-bridge', version: '0.1.0' }, { capabilities: {} })
    client = generation
    let settled = false
    generation.onclose = () => {
      // Only a connection that had already settled (connected + synced) and
      // then dropped schedules a reconnect from here; failed attempts settle
      // through the catch path below.
      if (disposed || client !== generation) return
      client = undefined
      if (settled) {
        debug('established connection closed — reconnect')
        scheduleReconnect()
      }
    }
    try {
      const startedAt = Date.now()
      const next = await connectAndSync(generation, ctx, opts, debug)
      settled = true
      debug(`connected + ${next.size} tools registered in ${Date.now() - startedAt}ms`)
      if (disposed || client !== generation) {
        for (const dispose of next.values()) dispose()
        return
      }
      // Swap only after the new generation fully synced.
      unregisterAll()
      disposers = next
      if (failedAttempts > 0) ctx.logger.info(`${label}: reconnected and re-synced tools`)
      failedAttempts = 0
    } catch (error) {
      settled = true
      if (disposed) return
      debug(`attempt failed: ${String(error?.message ?? error)}`)
      ctx.logger.warn(`${label}: connection attempt failed: ${String(error)}`)
      try { await generation.close() } catch { /* transport already gone */ }
      if (client === generation) {
        client = undefined
        scheduleReconnect()
      }
    }
  }

  // Host-side send capability for other plugins (e.g. dsh-automation delivery):
  // exposes the underlying Hermes MCP client so outbound gateway messages can
  // be sent without an agent session. Fails closed when not connected.
  ctx.provide('hermes-gateway-sender', {
    async send(target, message) {
      if (disposed || client === undefined) {
        throw new Error('dsh-hermes-bridge is not connected to the Hermes MCP server')
      }
      const result = await client.request(
        { method: 'tools/call', params: { name: 'messages_send', arguments: { target, message } } },
        RawCallToolResultSchema,
        { timeout: opts.toolCallTimeoutMs },
      )
      if (result.isError === true) {
        const text = Array.isArray(result.content)
          ? result.content.map((block) => (block && typeof block.text === 'string' ? block.text : '')).join('')
          : String(result.content ?? '')
        throw new Error(text || 'Hermes messages_send returned an error')
      }
      return result
    },
  })

  ctx.effect(() => {
    return () => {
      disposed = true
      debug('disposed')
      if (reconnectTimer !== undefined) {
        clearTimeout(reconnectTimer)
        reconnectTimer = undefined
      }
      const current = client
      client = undefined
      if (current !== undefined) void current.close().catch(() => {})
      unregisterAll()
    }
  }, 'dsh-hermes-bridge.connection')

  // Connect in the background: Hermes' cold start (60–120 s) means a blocking
  // apply() would stall plugin activation — and when this row is mounted by
  // the live patch watcher, a long activation gets rolled back right after it
  // completes. The tools appear once the first connect + sync settles.
  void connectGeneration().catch((error) => {
    if (!disposed) ctx.logger.warn(`${label}: unexpected connect error: ${String(error)}`)
  })
}
