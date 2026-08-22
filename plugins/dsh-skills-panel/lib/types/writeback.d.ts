/**
 * Skills & MCP experience writeback, modeled on dsh-mnemon's idle review:
 *
 * Every agent gets a per-agent owner that listens to `agent/turn-stopping`.
 * When the session shows skill / `mcp__*` tool activity and the agent goes
 * idle for a configurable delay, the owner starts ONE-SHOT `fork` subagent
 * that inherits the parent conversation, reads the current SKILL.md bodies
 * through the official `skill` tool, and returns a structured proposal of
 * new experience notes. The HOST (never the subagent) validates each note,
 * deduplicates it against a SHA-256 index, and writes it into the target
 * SKILL.md (`## 使用经验（dsh-skills-panel 维护）` section) or the shared
 * `mcp-experiences.md` file under `$DSH_HOME/skills-panel/`.
 */
import type { AgentLike, Context } from '@deepseek-ai/cordis';
export interface WritebackConfig {
    enabled: boolean;
    idleMs: number;
    maxPerSession: number;
    maxNoteChars: number;
    skillDirs: string[];
}
export declare function normalizeWritebackConfig(raw: unknown): WritebackConfig;
export interface WritebackStats {
    enabled: boolean;
    lastAction: string;
    lastSummary: string;
    lastAt: string;
    runs: number;
    failures: number;
}
export declare class WritebackManager {
    private readonly ctx;
    private readonly config;
    private readonly owners;
    constructor(ctx: Context, config: WritebackConfig);
    start(): () => void;
    install(agent: AgentLike): void;
    /** Latest writeback outcome across agents, for the panel. */
    stats(): WritebackStats;
}
