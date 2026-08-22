/** Fullscreen Skills & MCP view: two lists with enable/disable switches.
 *  Skill rows toggle through a rank-0 registry shadow; MCP rows toggle the
 *  profile's cordis.patch.yml `disabled` override rows (hot-applied by the
 *  official patch watcher). All colors come from --dsw-* theme tokens. */
import type { PanelViewProps } from './contracts.js';
export declare function PanelView({ t, usePanelState, refresh, setSkillEnabled, setMcpEnabled }: PanelViewProps): JSX.Element;
