# dsh-hermes-bridge3

A dsh plugin that exposes the Hermes agent's messaging conversations to a
DeepSeek Harness agent over MCP — without modifying dsh source.

It spawns `hermes mcp serve` (Hermes' own stdio MCP server) and registers its
tools on `ctx.tools` under `mcp__hermes__<rawName>` names. Hermes' cold start
takes 60–120 s (it initializes its outbound MCP servers first), which exceeds
the stock MCP SDK's 60 s initialize timeout; this plugin passes its own
`startupTimeoutMs` (default 180 s) to the handshake and tool discovery.

## Install

```sh
# 1. add the plugin as an out-of-tree dependency of the web profile
cd ~/.dsh/profiles/web
pnpm add "file:/path/to/dsh-hermes-bridge3"

# 2. mount it in the profile patch layer (~/.dsh/profiles/web/cordis.patch.yml)
```

```yaml
- insert:
    - id: mcp-hermes
      name: 'dsh-hermes-bridge3'
      config:
        serverName: hermes
        command: /home/yuchen_wang/.local/bin/hermes
        args: ['mcp', 'serve']
        startupTimeoutMs: 180000
        allowedTools:
          - conversations_list
          - conversation_get
          - messages_read
          - attachments_fetch
          - events_poll
          - events_wait
          - channels_list
          - permissions_list_open
          # - messages_send
          # - permissions_respond
        reconnect:
          enabled: true
          maxAttempts: 20
```

`cordis.patch.yml` is live-reloaded for **config** changes, but plugin **code**
changes require a Host restart (host plugin modules are cached per resolved
path).

## Exposed tools

Whatever `hermes mcp serve` advertises — currently 10 tools:

`conversations_list`, `conversation_get`, `messages_read`, `attachments_fetch`,
`events_poll`, `events_wait`, `messages_send`, `channels_list`,
`permissions_list_open`, `permissions_respond`.

## Config

| Field | Default | Description |
|---|---|---|
| `serverName` | `hermes` | Tool-name namespace (`mcp__<serverName>__…`) |
| `command` | `/home/yuchen_wang/.local/bin/hermes` | Hermes executable |
| `args` | `['mcp', 'serve']` | Arguments, no shell interpolation |
| `startupTimeoutMs` | `180000` | Timeout per initialize handshake and `tools/list` request |
| `toolCallTimeoutMs` | `60000` | Timeout per tool call |
| `allowedTools` | `[]` (all) | Raw tool-name allowlist; when non-empty, only listed tools become callable |
| `envAllow` | `[]` | Extra env names forwarded to the child (on top of the built-in allowlist) |
| `maxResultChars` | `4000` | Cap on the per-call result text the model sees |
| `maxDescriptionChars` | `1000` | Cap on each tool description injected into the prompt |
| `reconnect.enabled` | `true` | Respawn after a lost connection |
| `reconnect.maxAttempts` | `20` | Consecutive failures before giving up |
| `reconnect.initialDelayMs` | `500` | First backoff delay (doubles per attempt) |
| `reconnect.maxDelayMs` | `30000` | Backoff ceiling |
| `debugLog` | unset | Absolute path for lifecycle diagnostics (relative paths are ignored) |

## Security model

The bridge sits between an external process and the model prompt, so it
hardens both boundaries:

- **Tool allowlist** — `allowedTools` gates which remote tools become callable.
  Write-capable tools (`messages_send`, `permissions_respond`) are excluded in
  the example config; enable them explicitly if needed.
- **Env allowlist** — the child environment is built from an explicit
  allowlist (`PATH`, `HOME`, `USER`, `SHELL`, `LANG`, `LC_*`, `TERM`,
  `TMPDIR`, `TZ`, `XDG_RUNTIME_DIR` + `envAllow`). No denylist matching:
  credentials, provider keys, and `DSH_*` never leak implicitly.
- **Prompt-injection surface** — remote tool descriptions are stripped of
  control characters and truncated to `maxDescriptionChars`; results are
  truncated to `maxResultChars` so a hostile server cannot inflate context.
- **Diagnostics** — `debugLog` must be an absolute path; anything else is
  ignored.

## Notes

- Tool calls time out and abort through the dsh execution signal.
- Image/audio/resource MCP content blocks become placeholders in model context
  (same lossy text projection as the built-in mcp-client).
- `test.mjs` verifies the hardening against the real `hermes mcp serve` with a
  mocked dsh context (allowlist filtering, description cap, execute path,
  disposal).
