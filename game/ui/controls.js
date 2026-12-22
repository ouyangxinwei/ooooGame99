/**
 * @module ui/controls
 * Responsibility: the bar above the view: pause, map and bag during a run, and the debug panel's switch.
 *   Everything else is in the menus (0170).
 * Owns state: none beyond button visibility.
 * Public API: createControls(host, commands, text) -> { update(view) }
 * Depends on: core/run-status
 *
 * Buttons only call commands injected by app/ (standard 5.4); they never touch game state.
 */
import { RUN_STATUS } from "../core/run-status.js";

/**
 * @param {HTMLElement} host
 * @param {{ pause: () => void, resume: () => void, toggleMap: () => void, toggleBag: () => void, togglePanel: () => void }} commands
 * @param {object} text UI text (data/ui-text).
 */
export function createControls(host, commands, text) {
  const doc = host.ownerDocument;
  const make = (label, onClick) => {
    const button = doc.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", (event) => {
      onClick();
      // After a mouse click give the keys back to the game; keyboard users keep their place (detail 0).
      if (event.detail > 0) button.blur();
    });
    host.append(button);
    return button;
  };
  const pauseButton = make(text.buttons.pause, () => commands.pause());
  const resumeButton = make(text.buttons.resume, () => commands.resume());
  const mapButton = make(text.buttons.map, () => commands.toggleMap());
  const bagButton = make(text.buttons.bag, () => commands.toggleBag());
  const panelButton = make(text.buttons.hidePanel, () => commands.togglePanel());

  /** @param {{ runStatus: string, panelVisible: boolean }} view */
  function update({ runStatus, panelVisible }) {
    pauseButton.hidden = runStatus !== RUN_STATUS.RUNNING;
    resumeButton.hidden = runStatus !== RUN_STATUS.PAUSED;
    mapButton.hidden = runStatus !== RUN_STATUS.RUNNING;
    bagButton.hidden = runStatus !== RUN_STATUS.RUNNING;
    panelButton.textContent = panelVisible ? text.buttons.hidePanel : text.buttons.showPanel;
  }

  return Object.freeze({ update });
}
