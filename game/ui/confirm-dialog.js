/**
 * @module ui/confirm-dialog
 * Responsibility: ask before something that throws progress or a save away (0169, UI design section 7.2).
 * Owns state: the question on screen (interface state only, never saved).
 * Public API: createConfirmDialog(host, text) -> { ask(kind, { onYes, onNo }), dismiss(), cancel(), isOpen() }
 * Depends on: ui/panel-elements
 */
import { createPanelElements } from "./panel-elements.js";

/** @param {HTMLElement} host @param {object} text data.text.confirm: { yes, no, questions: { kind: text } }. */
export function createConfirmDialog(host, text) {
  const { element, button, replace } = createPanelElements(host);
  let pending = null;
  host.hidden = true;
  host.setAttribute("role", "alertdialog");

  /** @param {string} kind A question of text.questions. @param {{ onYes: () => void, onNo?: () => void }} answers */
  function ask(kind, answers) {
    pending = answers;
    host.hidden = false;
    const row = element("div", "bag-row");
    const no = button(text.no, cancel);
    row.append(button(text.yes, () => close()?.onYes()), no);
    replace([element("div", "", text.questions[kind]), row]);
    // The harmless answer is the one a hasty key press gives.
    no.focus();
  }

  function close() {
    const answers = pending;
    pending = null;
    host.hidden = true;
    return answers;
  }

  function cancel() {
    close()?.onNo?.();
  }

  /** dismiss takes the question away without an answer, when another command settles the matter. */
  return Object.freeze({ ask, dismiss: () => void close(), cancel, isOpen: () => pending !== null });
}
