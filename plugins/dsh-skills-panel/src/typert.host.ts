/**
 * Host-face Typert manifest for the dsh-skills-panel `skillsMcpPanel` service,
 * registered by typert-loader via this package's `./typert` export. Hand-written
 * in the same shape @deepseek-ai/dsh-typert-generator emits; every strict codec
 * is backed by a zod v4 schema (validated by typert-loader at registration).
 */

import { z } from 'zod'

const skillSchema = z.object({
  name: z.string(),
  description: z.string(),
  whenToUse: z.string(),
  source: z.string(),
  provider: z.string(),
  modelInvocable: z.boolean(),
  userInvocable: z.boolean(),
  disabled: z.boolean(),
})

const mcpServerSchema = z.object({
  id: z.string(),
  pluginName: z.string(),
  serverName: z.string(),
  transport: z.string(),
  url: z.string(),
  command: z.string(),
  disabled: z.boolean(),
  managed: z.boolean(),
})

const writebackSchema = z.object({
  enabled: z.boolean(),
  lastAction: z.string(),
  lastSummary: z.string(),
  lastAt: z.string(),
  runs: z.number(),
  failures: z.number(),
})

const stateSchema = z.object({
  ok: z.boolean(),
  message: z.string(),
  skills: z.array(skillSchema),
  mcpServers: z.array(mcpServerSchema),
  patchPath: z.string(),
  writeback: writebackSchema,
})

const stateCodec = { mode: 'strict', typeSymbol: 'dsh-skills-panel#PanelState', schema: stateSchema }
const stringCodec = { mode: 'strict', typeSymbol: 'dsh-skills-panel#String', schema: z.string() }
const booleanCodec = { mode: 'strict', typeSymbol: 'dsh-skills-panel#Boolean', schema: z.boolean() }

export const TYPERT = {
  package: '@dsh-external/dsh-skills-panel',
  face: 'host',
  schemas: [],
  invocations: [
    {
      id: '@dsh-external/dsh-skills-panel#skillsMcpPanel/getState',
      service: 'skillsMcpPanel',
      namespace: 'skillsMcpPanel',
      method: 'getState',
      invocation: { kind: 'direct' },
      parameters: [
        { name: 'sessionId', wire: 'sessionId', source: 'json', codec: stringCodec },
      ],
      result: stateCodec,
    },
    {
      id: '@dsh-external/dsh-skills-panel#skillsMcpPanel/setSkillEnabled',
      service: 'skillsMcpPanel',
      namespace: 'skillsMcpPanel',
      method: 'setSkillEnabled',
      invocation: { kind: 'direct' },
      parameters: [
        { name: 'sessionId', wire: 'sessionId', source: 'json', codec: stringCodec },
        { name: 'name', wire: 'name', source: 'json', codec: stringCodec },
        { name: 'enabled', wire: 'enabled', source: 'json', codec: booleanCodec },
      ],
      result: stateCodec,
    },
    {
      id: '@dsh-external/dsh-skills-panel#skillsMcpPanel/setMcpEnabled',
      service: 'skillsMcpPanel',
      namespace: 'skillsMcpPanel',
      method: 'setMcpEnabled',
      invocation: { kind: 'direct' },
      parameters: [
        { name: 'sessionId', wire: 'sessionId', source: 'json', codec: stringCodec },
        { name: 'id', wire: 'id', source: 'json', codec: stringCodec },
        { name: 'enabled', wire: 'enabled', source: 'json', codec: booleanCodec },
      ],
      result: stateCodec,
    },
  ],
  model: {
    services: [
      {
        description: 'Skills & MCP workbench service (ctx.skillsMcpPanel): lists skills and MCP servers with enable/disable toggles.',
        summary: 'Skills & MCP workbench service (ctx.skillsMcpPanel).',
        tags: [],
        jsDoc: '/** Skills & MCP workbench service (ctx.skillsMcpPanel): lists skills and MCP servers with enable/disable toggles. */',
        key: 'skillsMcpPanel',
        exportName: 'SkillsMcpPanelService',
        members: [
          {
            kind: 'method',
            name: 'getState',
            signature: 'getState(sessionId: string): PanelState',
            summary: 'List every skill and MCP server with their current enabled state.',
            jsDoc: '/**\n * List every skill and MCP server with their current enabled state.\n * @returns The complete workbench snapshot.\n */',
          },
          {
            kind: 'method',
            name: 'setSkillEnabled',
            signature: 'setSkillEnabled(sessionId: string, name: string, enabled: boolean): PanelState',
            summary: 'Disable or re-enable one skill (shadowed through a rank-0 provider).',
            jsDoc: '/**\n * Disable or re-enable one skill (shadowed through a rank-0 provider).\n * @param name - kebab-case skill name.\n * @param enabled - desired enabled state.\n * @returns The refreshed workbench snapshot.\n */',
          },
          {
            kind: 'method',
            name: 'setMcpEnabled',
            signature: 'setMcpEnabled(sessionId: string, id: string, enabled: boolean): PanelState',
            summary: 'Disable or re-enable one MCP server entry through cordis.patch.yml.',
            jsDoc: '/**\n * Disable or re-enable one MCP server entry through cordis.patch.yml.\n * @param id - loader entry id of the MCP server.\n * @param enabled - desired enabled state.\n * @returns The refreshed workbench snapshot.\n */',
          },
        ],
        types: [],
      },
    ],
    events: [],
    objects: [],
  },
}

export default TYPERT
