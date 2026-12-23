/**
 * @module ui/confirm-dialog
 * Responsibility: ask before something that throws progress or a save away (0169, UI design section 7.2).
 * Owns state: the question on screen (interface state only, never saved).
 * Public API: createConfirmDialog(host, text) -> { ask(kind, { onYes, onNo }), dismiss(), cancel(), isOpen() }
 * Depends on: ui/panel-elements
 */
import { createPanelElements } from "./panel-elements.js";

/** @param {HTMLElement} host @param {object} text data.text.confirm: { yes, no, questions: { kind: text }, answers: { kind: { yes, no } } }. */
export function createConfirmDialog(host, text) {
  const { element, button, replace } = createPanelElements(host);
  let pending = null;
  let asker = null;
  host.hidden = true;
  host.setAttribute("role", "alertdialog");

  /**
   * @param {string} kind A question of text.questions.
   * @param {{ onYes: () => void, onNo?: () => void, returnFocus?: boolean, message?: string }} answers returnFocus: the button that
   *   asked stays on screen and gets the focus back. message: the words of a question that is not always the same.
   */
  function ask(kind, answers) {
    pending = answers;
    asker = answers.returnFocus ? host.ownerDocument.activeElement : null;
    host.hidden = false;
    const row = element("div", "bag-row");
    const { yes, no: refusal } = text.answers?.[kind] ?? text;
    const no = button(refusal, cancel);
    row.append(button(yes, () => close()?.onYes()), no);
    replace([element("div", "", answers.message ?? text.questions[kind]), row]);
    // The harmless answer is the one a hasty key press gives.
    no.focus();
  }

  function close() {
    const answers = pending;
    pending = null;
    host.hidden = true;
    asker?.focus();
    asker = null;
    return answers;
  }

  function cancel() {
    close()?.onNo?.();
  }

  /** dismiss takes the question away without an answer, when another command settles the matter. */
  return Object.freeze({ ask, dismiss: () => void close(), cancel, isOpen: () => pending !== null });
}
