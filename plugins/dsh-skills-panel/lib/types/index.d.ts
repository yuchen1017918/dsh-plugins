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
import type { Context } from '@deepseek-ai/cordis';
export declare const name = "dsh-skills-panel";
export declare const inject: readonly ["skills", "loader"];
export declare function apply(ctx: Context, rawConfig?: unknown): void;
