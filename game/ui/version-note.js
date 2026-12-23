/**
 * @module ui/version-note
 * Responsibility: tell the player over the view that the page is older than the game on the server (0169,
 *   UI design section 2.4). It stays until the page is loaded again or the player closes it.
 * Owns state: whether it was shown (interface state only).
 * Public API: createVersionNote(host, text, { onReload }) -> { show(versionStatus), showWorking() }
 * Depends on: ui/panel-elements
 */
import { createPanelElements } from "./panel-elements.js";

/**
 * @param {HTMLElement} host Hidden until the page is known to be outdated.
 * @param {{ message: string, reload: string, close: string, working: string }} text
 * @param {{ onReload: () => void }} commands
 */
export function createVersionNote(host, text, { onReload }) {
  const { element, button, replace } = createPanelElements(host);
  let shown = false;
  host.hidden = true;

  /** @param {{ status: string }} versionStatus Of app/version-check. */
  function show({ status }) {
    if (shown || status !== "mismatch") return;
    shown = true;
    replace([element("span", "", text.message), button(text.reload, onReload), button(text.close, () => { host.hidden = true; })]);
    host.hidden = false;
  }

  /** While the new files are fetched: nothing to press twice. */
  function showWorking() {
    replace([element("span", "", text.working)]);
    host.hidden = false;
  }

  return Object.freeze({ show, showWorking });
}
