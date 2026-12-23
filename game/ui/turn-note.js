/**
 * @module ui/turn-note
 * Responsibility: ask the player of an upright phone to turn it (0178, UI design section 10). When it shows is
 *   up to the style sheet: a touch screen held upright. Closed, it stays away until the page is loaded again.
 * Owns state: none (the host's hidden attribute).
 * Public API: createTurnNote(host, text)
 * Depends on: ui/panel-elements
 */
import { createPanelElements } from "./panel-elements.js";

/**
 * The advice to turn a phone; closed by its button.
 * @param {HTMLElement} host
 * @param {{ message: string, close: string }} text
 */
export function createTurnNote(host, text) {
  const { element, button, replace } = createPanelElements(host);
  replace([element("span", "", text.message), button(text.close, () => { host.hidden = true; })]);
}
