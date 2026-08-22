/**
 * dsh-session-guard — Cordis entry for the DSH plugin.
 *
 * One corrupt session log used to take down the WHOLE session list
 * (community #1043/#1047/#1473/#1550/#2590/#2002): the JSONL backend's
 * list() parses every artifact and throws on the first undecodable one.
 *
 * This plugin, all without replacing any service:
 *
 *   - boot sweep: quarantines (renames, never deletes) artifacts whose
 *     first zstd frame fails to decode or whose header line is invalid;
 *   - list/listSnapshots: on throw → sweep → retry once;
 *   - load/inspect: on corruption → quarantine the named artifact → rethrow;
 *   - `session_guard` doctor tool: status / list / sweep / restore / purge.
 *
 * Quarantined bytes stay in `quarantineDir` with a JSONL ledger, so a broken
 * session is recoverable by hand or via explicit restore.
 *
 * Config (cordis.patch.yml), all optional:
 *
 *   sessionsRoot      backend root, default ~/.dsh/sessions
 *   quarantineDir     default ~/.dsh/session-quarantine
 *   sweepOnBoot       default true
 *   maxFrameProbeBytes  probe read cap, default 262144
 *
 * Zero runtime dependencies (Node's built-in zlib zstd support).
 *
 * @module dsh-session-guard
 */

import os from 'node:os'
import path from 'node:path'
import { QuarantineStore } from './src/quarantine.js'
import { wrapPersistence } from './src/wrapper.js'

/** Cordis plugin name used by loader diagnostics. */
export const name = 'dsh-session-guard'

/** Services required by this plugin. */
export const inject = ['tools']

export const DEFAULT_MAX_PROBE_BYTES = 262144

function resolveConfig(config) {
  const raw = config && typeof config === 'object' ? config : {}
  const home = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
  return {
    sessionsRoot: typeof raw.sessionsRoot === 'string' && raw.sessionsRoot.length > 0
      ? raw.sessionsRoot
      : path.join(home, 'sessions'),
    quarantineDir: typeof raw.quarantineDir === 'string' && raw.quarantineDir.length > 0
      ? raw.quarantineDir
      : path.join(home, 'session-quarantine'),
    sweepOnBoot: raw.sweepOnBoot !== false,
    maxFrameProbeBytes: Number.isFinite(raw.maxFrameProbeBytes) && raw.maxFrameProbeBytes > 0
      ? raw.maxFrameProbeBytes
      : DEFAULT_MAX_PROBE_BYTES,
  }
}

const TOOL_DEFINITION = {
  name: 'session_guard',
  description:
    'Inspect and manage quarantined DSH session logs: run a sweep, list quarantined ' +
    'artifacts, restore one back to its original location, or permanently purge one. ' +
    'restore/purge act only on the exact quarantine filename given.',
  parameters: {
    type: 'object',
    properties: {
      action: {
        type: 'string',
        enum: ['status', 'list', 'sweep', 'restore', 'purge'],
        description: 'status: counts + dir; list: quarantined files; sweep: probe now; restore/purge: act on one file',
      },
      file: {
        type: 'string',
        description: 'Quarantine filename (required for restore/purge).',
      },
    },
    required: ['action'],
  },
  output: {
    schema: {
      type: 'object',
      additionalProperties: false,
      required: ['action', 'result'],
      properties: {
        action: { type: 'string' },
        result: { type: 'object', additionalProperties: true },
      },
    },
    render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
  },
}

/**
 * Activate the plugin: build the quarantine store, guard the shared
 * persistence instance once it is provided, register the doctor tool, and
 * run the boot sweep when enabled.
 *
 * @param {import('@deepseek-ai/cordis').Context} ctx plugin context
 * @param {object} config raw plugin config from cordis.patch.yml
 */
export function apply(ctx, config) {
  const opts = resolveConfig(config)
  const store = new QuarantineStore({ dir: opts.quarantineDir, logger: ctx.logger })
  const sweepNow = () => store.sweep(opts.sessionsRoot, { maxProbeBytes: opts.maxFrameProbeBytes })

  ctx.inject(['sessionPersistence'], (scope) => {
    const persistence = scope.get('sessionPersistence')
    wrapPersistence(persistence, {
      store,
      sessionsRoot: opts.sessionsRoot,
      sweepNow,
      logger: ctx.logger,
    })
  })

  const disposer = ctx.tools.register({
    ...TOOL_DEFINITION,
    execute: async (args) => {
      const action = args && typeof args.action === 'string' ? args.action : 'status'
      const file = args && typeof args.file === 'string' ? args.file : undefined
      switch (action) {
        case 'status':
          return { action, result: { ...(await store.status()), ledger: store.ledgerPath } }
        case 'list':
          return { action, result: { files: await store.list() } }
        case 'sweep':
          return { action, result: await sweepNow() }
        case 'restore': {
          if (!file) return { action, result: { error: 'restore requires the `file` parameter' } }
          return { action, result: await store.restore(file) }
        }
        case 'purge': {
          if (!file) return { action, result: { error: 'purge requires the `file` parameter' } }
          return { action, result: await store.purge(file) }
        }
        default:
          return { action, result: { error: `unknown action "${action}"` } }
      }
    },
  })

  ctx.on('dispose', () => {
    try {
      disposer()
    } catch {
      /* registration disposal is best-effort */
    }
  })

  if (opts.sweepOnBoot) {
    // Fire-and-forget: the sweep must never delay or break boot.
    void sweepNow().then((result) => {
      if (result.quarantined.length > 0 || result.scanned > 0) {
        ctx.logger.info(
          `[session-guard] boot sweep: scanned=${result.scanned} quarantined=${result.quarantined.length}`,
        )
      }
    })
  }
  ctx.logger.info(
    `[session-guard] armed: root=${opts.sessionsRoot} quarantine=${opts.quarantineDir} sweepOnBoot=${opts.sweepOnBoot}`,
  )
}

export { QuarantineStore, wrapPersistence }
