/** Floating selection toolbar: when text inside the conversation pane is
 *  selected, a small "复制 / 引用" pill pops up above the selection end.
 *  Only real DOM selections inside the chat flow count (composer textarea
 *  selections are skipped); the toolbar hides on collapse, outside
 *  pointer-down, Escape, and while scrolling (it re-appears on scrollend if
 *  the selection survived). Pointer-down on the toolbar is prevented so the
 *  selection survives a button click. */
import type { Translate } from './contracts.js';
/**
 * Mount the selection listener set; returns the disposer.
 * @param t - locale translate for the toolbar labels.
 */
export declare function installSelectionToolbar(t: Translate): () => void;
