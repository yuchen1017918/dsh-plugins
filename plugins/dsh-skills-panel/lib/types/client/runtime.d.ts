/** Client runtime over the `remote.skillsMcpPanel` Typert service: skill and
 *  MCP server rows with enable/disable toggles. The Typert namespace can mount
 *  after this plugin's apply, so failures are retried every 5s while the
 *  panel stays open; after an MCP toggle the state is re-fetched after a
 *  short delay because the cordis patch watcher applies the new `disabled`
 *  row asynchronously. */
import type { ClientContext } from './contracts.js';
export interface SkillRow {
    name: string;
    description: string;
    whenToUse: string;
    source: string;
    provider: string;
    modelInvocable: boolean;
    userInvocable: boolean;
    disabled: boolean;
}
export interface McpServerRow {
    id: string;
    pluginName: string;
    serverName: string;
    transport: string;
    url: string;
    command: string;
    disabled: boolean;
    managed: boolean;
}
export interface WritebackState {
    enabled: boolean;
    lastAction: string;
    lastSummary: string;
    lastAt: string;
    runs: number;
    failures: number;
}
export interface PanelState {
    ok: boolean;
    message: string;
    skills: SkillRow[];
    mcpServers: McpServerRow[];
    patchPath: string;
    writeback: WritebackState;
}
export type PanelClientState = {
    status: 'loading';
    error: null;
    state: null;
} | {
    status: 'ready';
    error: null;
    state: PanelState;
} | {
    status: 'error';
    error: string;
    state: PanelState | null;
};
export interface PanelRuntime {
    source: {
        subscribe(listener: () => void): () => void;
        getSnapshot(): PanelClientState;
    };
    refresh(): Promise<void>;
    setSkillEnabled(name: string, enabled: boolean): Promise<boolean>;
    setMcpEnabled(id: string, enabled: boolean): Promise<boolean>;
}
export declare function createPanelRuntime(ctx: ClientContext): PanelRuntime;
