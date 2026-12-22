/**
 * @module ui/controls
 * Responsibility: start / control mode / pause / resume / restart / return / bag / sound / save buttons and the debug panel toggle.
 * Owns state: none (buttons reflect the run status and save presence passed in).
 * Public API: createControls(host, commands, text) -> { update({ runStatus, panelVisible, hasSave, controlMode, soundOn }) }
 * Depends on: core/run-status
 *
 * Buttons only call the command functions injected by app/ (standard 4.2.2); they never touch game state.
 */
import { RUN_STATUS } from "../core/run-status.js";

/**
 * @param {HTMLElement} host
 * @param {{ start: Function, toggleControlMode?: Function, returnToStart?: Function, toggleBag?: Function, toggleSound?: Function, pause: Function, resume: Function, restart: Function, togglePanel: Function,
 *   restoreSave?: Function, exportSave?: Function, importSaveText?: (text: string) => void,
 *   importReadFailed?: () => void }} commands
 * @param {object} text UI_TEXT.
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
  const startButton = make(text.buttons.start, () => commands.start());
  const modeButton = make("", () => commands.toggleControlMode?.());
  const pauseButton = make(text.buttons.pause, () => commands.pause());
  const resumeButton = make(text.buttons.resume, () => commands.resume());
  const restartButton = make(text.buttons.restart, () => commands.restart());
  const returnButton = make(text.buttons.returnToStart, () => commands.returnToStart?.());
  const bagButton = make(text.buttons.bag, () => commands.toggleBag?.());
  const restoreButton = make(text.buttons.restoreSave, () => commands.restoreSave?.());
  const exportButton = make(text.buttons.exportSave, () => commands.exportSave?.());
  const fileInput = doc.createElement("input");
  fileInput.type = "file";
  fileInput.accept = ".json,application/json";
  fileInput.hidden = true;
  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    fileInput.value = "";
    if (!file) return;
    // ui/ only reads the text; app/ parses and validates it (standard 7).
    file.text().then(
      (content) => commands.importSaveText?.(content),
      () => commands.importReadFailed?.(),
    );
  });
  host.append(fileInput);
  const importButton = make(text.buttons.importSave, () => fileInput.click());
  const soundButton = make("", () => commands.toggleSound?.());
  const panelButton = make(text.buttons.hidePanel, () => commands.togglePanel());

  /** @param {{ runStatus: string, panelVisible: boolean, hasSave?: boolean, controlMode?: string, soundOn?: boolean }} view */
  function update({ runStatus, panelVisible, hasSave = false, controlMode, soundOn = true }) {
    const usable = runStatus !== RUN_STATUS.FAILED;
    restoreButton.hidden = !usable;
    restoreButton.disabled = !hasSave;
    exportButton.hidden = !usable;
    exportButton.disabled = !hasSave;
    importButton.hidden = !usable;
    startButton.hidden = runStatus !== RUN_STATUS.NOT_STARTED;
    modeButton.hidden = runStatus !== RUN_STATUS.NOT_STARTED;
    modeButton.textContent = `${text.buttons.controlMode}：${text.controlMode[controlMode] ?? ""}`;
    returnButton.hidden = runStatus !== RUN_STATUS.RUNNING && runStatus !== RUN_STATUS.PAUSED;
    bagButton.hidden = runStatus !== RUN_STATUS.RUNNING;
    pauseButton.hidden = runStatus !== RUN_STATUS.RUNNING;
    resumeButton.hidden = runStatus !== RUN_STATUS.PAUSED;
    restartButton.hidden = runStatus !== RUN_STATUS.RUNNING && runStatus !== RUN_STATUS.PAUSED;
    soundButton.textContent = soundOn ? text.buttons.soundOn : text.buttons.soundOff;
    panelButton.textContent = panelVisible ? text.buttons.hidePanel : text.buttons.showPanel;
  }

  return Object.freeze({ update });
}
