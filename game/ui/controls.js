/**
 * @module ui/controls
 * Responsibility: start / pause / resume / restart buttons and the debug panel toggle.
 * Owns state: none (buttons reflect the run status passed in).
 * Public API: createControls(host, commands, text) -> { update({ runStatus, panelVisible }) }
 * Depends on: core/run-status
 *
 * Buttons only call the command functions injected by app/ (standard 4.2.2); they never touch game state.
 */
import { RUN_STATUS } from "../core/run-status.js";

/**
 * @param {HTMLElement} host
 * @param {{ start: Function, pause: Function, resume: Function, restart: Function, togglePanel: Function }} commands
 * @param {object} text UI_TEXT.
 */
export function createControls(host, commands, text) {
  const doc = host.ownerDocument;
  const make = (label, onClick) => {
    const button = doc.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", onClick);
    host.append(button);
    return button;
  };
  const startButton = make(text.buttons.start, () => commands.start());
  const pauseButton = make(text.buttons.pause, () => commands.pause());
  const resumeButton = make(text.buttons.resume, () => commands.resume());
  const restartButton = make(text.buttons.restart, () => commands.restart());
  const panelButton = make(text.buttons.hidePanel, () => commands.togglePanel());

  /** @param {{ runStatus: string, panelVisible: boolean }} view */
  function update({ runStatus, panelVisible }) {
    startButton.hidden = runStatus !== RUN_STATUS.NOT_STARTED;
    pauseButton.hidden = runStatus !== RUN_STATUS.RUNNING;
    resumeButton.hidden = runStatus !== RUN_STATUS.PAUSED;
    restartButton.hidden = runStatus !== RUN_STATUS.RUNNING && runStatus !== RUN_STATUS.PAUSED;
    panelButton.textContent = panelVisible ? text.buttons.hidePanel : text.buttons.showPanel;
  }

  return Object.freeze({ update });
}
