/**
 * @module ui/control-hints
 * Responsibility: one line over the bottom of the view telling the player what they can do now: the
 *   interaction in reach, the fight keys, or the objective and all keys; which mode a new run will use.
 * Owns state: the text currently shown (interface state only, never saved).
 * Public API: createControlHints(host, data) -> { update(snapshot, device) }
 * Depends on: core/control-mode, core/run-status, rules/perception, rules/queries
 *
 * Hidden while the story overlay uses the same place, and in a running autopilot demo.
 */
import { CONTROL_MODE } from "../core/control-mode.js";
import { RUN_STATUS } from "../core/run-status.js";
import { canPerceive } from "../rules/perception.js";
import { getActiveDialogue, getEncounterView, getFightActions, getInteractionPrompt, getObjective, isResultStage } from "../rules/queries.js";

/**
 * @param {{ action?: string, kind: string, name: string }} prompt From getInteractionPrompt.
 * @param {object} names The controls of the device.
 * @param {object} text The hints of UI_TEXT.
 * @returns {string} The control, what it does now, and with what.
 */
export function describePrompt(prompt, names, text) {
  return `${names.interact ? `${names.interact} ` : ""}${prompt.action ?? text.interact[prompt.kind]}：${prompt.name}`;
}

/**
 * @param {HTMLElement} host Element inside the stage.
 * @param {object} data Frozen game data.
 */
export function createControlHints(host, data) {
  const text = data.text.hints;
  let shown = null;

  /**
   * @param {{ state: object, runStatus: string, controlMode: string, puzzleReminder?: boolean }} snapshot
   *   puzzleReminder: say now that there are hints for the puzzle (0185).
   * @param {string} device keyboard, touch or gamepad: the controls to name.
   */
  function update(snapshot, device) {
    const line = describe(snapshot, text[device]);
    if (line === shown) return;
    shown = line;
    host.textContent = line;
    host.hidden = line === "";
  }

  function describe({ state, runStatus, controlMode, puzzleReminder = false }, names) {
    const manual = controlMode === CONTROL_MODE.MANUAL;
    // The menus name the controls themselves.
    if (runStatus !== RUN_STATUS.RUNNING) return "";
    if (!manual || getActiveDialogue(state, data) || isResultStage(state, data)) return "";
    if (getEncounterView(state, data)?.status === "active") return `${names.combat}${describeActions(getFightActions(state, data), names)}`;
    const prompt = getInteractionPrompt(state, data);
    const perceive = names.perceive && canPerceive({ story: state, world: state.world, player: state.player }, data) ? `${names.perceive} ${text.perceiveButton}　` : "";
    const reminder = puzzleReminder ? `${text.puzzleReminder}　` : "";
    if (prompt) return `${reminder}${describePrompt(prompt, names, text)}${perceive && `　${perceive.trim()}`}`;
    if (reminder) return `${reminder}${perceive}`.trim();
    const objective = getObjective(state, data);
    return `${objective ? `${text.objective}：${objective.label}　` : ""}${perceive}${names.keys}`;
  }

  /** On a touch screen the buttons themselves tell it. */
  function describeActions({ skill, carried, device, item }, names) {
    const parts = [];
    for (const [key, one] of [[names.interact, device && { name: text.deviceAction, ...device }], [names.skill, skill], [names.carried, carried]]) if (one && key) parts.push(`${key} ${one.name}${one.problem ? `（${text.skillProblem[one.problem]}）` : ""}`);
    if (item && names.item) parts.push(`${names.item} ${item.name} ×${item.count}`);
    return parts.map((part) => ` · ${part}`).join("");
  }

  return Object.freeze({ update });
}
