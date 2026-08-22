// Standalone verification of the hardened dsh-hermes-bridge3 against the real
// hermes mcp serve: mocked dsh ctx, real MCP connection. Checks:
//   1. allowedTools filtering (only whitelisted tools registered)
//   2. description sanitization/truncation
//   3. tool execute path (real conversations_list call)
//   4. disposal unregisters everything
import { apply } from '/home/yuchen_wang/.dsh/profiles/web/node_modules/dsh-hermes-bridge3/index.js'

const t0 = Date.now()
const log = (m) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] ${m}`)

const registered = new Map() // publicName -> definition
const effectCleanup = []
const ctx = {
  tools: {
    register(definition) {
      registered.set(definition.name, definition)
      return () => registered.delete(definition.name)
    },
  },
  logger: { info: console.log, warn: console.warn, error: console.error },
  effect(callback) {
    effectCleanup.push(callback())
    return () => {}
  },
}

const config = {
  serverName: 'hermes',
  command: '/home/yuchen_wang/.local/bin/hermes',
  args: ['mcp', 'serve'],
  startupTimeoutMs: 180_000,
  toolCallTimeoutMs: 60_000,
  maxResultChars: 4_000,
  maxDescriptionChars: 200,
  allowedTools: ['conversations_list', 'channels_list'],
  debugLog: '/home/yuchen_wang/workspace/dsh-hermes-bridge-test.log',
  reconnect: { enabled: true, maxAttempts: 3 },
}

try {
  await apply(ctx, config)
  log('apply returned (non-blocking)')
  // Wait for the background connect + sync (hermes cold start 60-120s).
  for (let i = 0; i < 40 && registered.size === 0; i++) await new Promise(r => setTimeout(r, 5_000))
  log(`registered tools: [${[...registered.keys()].join(', ')}]`)
  if (registered.size !== 2) throw new Error(`expected exactly 2 whitelisted tools, got ${registered.size}`)

  const conv = registered.get('mcp__hermes__conversations_list')
  if (!conv) throw new Error('conversations_list missing')
  log(`description length: ${conv.description.length} (cap 200) — ${conv.description.endsWith('…') ? 'truncated' : 'full'}`)
  if (conv.description.length > 201) throw new Error('description not capped')

  log('executing conversations_list...')
  const result = await conv.execute({}, { signal: new AbortController().signal })
  const text = (result.content ?? []).map(b => b.text ?? '').join('\n')
  log(`execute OK: ${text.slice(0, 120)}`)

  // Dispose and confirm unregistration.
  for (const cleanup of effectCleanup) cleanup()
  await new Promise(r => setTimeout(r, 2_000))
  log(`after dispose, registered=${registered.size}`)
  if (registered.size !== 0) throw new Error('disposal did not unregister tools')
  log('ALL CHECKS PASSED')
} catch (e) {
  log(`FAILED: ${e?.message ?? e}`)
  console.error(e)
  process.exitCode = 1
} finally {
  for (const cleanup of effectCleanup) cleanup()
  process.exit(process.exitCode ?? 0)
}
