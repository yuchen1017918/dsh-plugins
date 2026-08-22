/** Minimal compile-time declarations for DSH packages supplied by the Host at runtime. */

declare module '@deepseek-ai/cordis' {
  export interface Context {
    effect<T>(factory: () => T | Promise<T>, label?: string): T
    on(name: string, listener: (...args: any[]) => any): () => void
    get(name: string): unknown
    provide(name: string, value: unknown): void
    baseUrl: string
    skills: SkillRegistryLike
    loader: LoaderLike
  }

  export interface SkillRegistryLike {
    list(options?: unknown): Promise<SkillSummaryLike[]>
    get(name: string, options?: unknown): Promise<SkillDefinitionLike | undefined>
    registerProvider(create: (control: SkillProviderControlLike) => SkillProviderLike): () => void
  }

  export interface SkillProviderControlLike {
    signal: AbortSignal
    invalidate: () => void
  }

  export interface SkillSummaryLike {
    name: string
    description: string
    whenToUse?: string
    invocation: { modelInvocable: boolean; userInvocable: boolean }
    source: string
    provider: string
  }

  export interface SkillDefinitionLike extends SkillSummaryLike {
    content: string
    path?: string
  }

  export interface SkillCandidateLike extends SkillSummaryLike {
    rank: number
    locator: unknown
  }

  export interface SkillProviderLike {
    name: string
    list: (options: unknown) => Promise<readonly SkillCandidateLike[]>
    get: (candidate: SkillCandidateLike, options: unknown) => Promise<SkillSummaryLike & { content: string } | undefined>
  }

  export interface LoaderEntryLike {
    options: {
      id?: string
      name?: string
      config?: unknown
      disabled?: boolean | null
    }
    disabled: boolean
  }

  export interface LoaderLike {
    entries(): Iterable<LoaderEntryLike>
  }

  export interface SubagentRunLike {
    id: string
    result: Promise<{
      stopReason: string
      structured?: unknown
    }>
    dispose(): Promise<void>
  }

  export interface SubagentsLike {
    start(name: string, request: {
      label?: string
      prompt: readonly { readonly type: 'text'; readonly text: string }[]
      parent: AgentLike
      signal: AbortSignal
      outputSchema?: unknown
      maxDepth?: number
      toolFilter?: { allow: readonly string[] }
      persona?: string
    }): Promise<SubagentRunLike>
  }

  export interface AgentLike {
    id: string
    status: string
    ctx: Context
    session: {
      header: { cwd?: string }
      events: readonly { type: string; data: Record<string, unknown> }[]
    }
  }

  export interface AgentsLike {
    get(sessionId: string): AgentLike | undefined
    roots(): AgentLike[]
  }

  export interface AgentPresetsLike {
    serviceFor(agent: AgentLike, name: string): unknown
  }
}

declare module 'js-yaml' {
  export function load(content: string): unknown
}
