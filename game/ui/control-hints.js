/**
 * @module ui/control-hints
 * Responsibility: one line over the bottom of the view telling the player what they can do now: the
 *   interaction in reach, the fight keys, or the objective and all keys; which mode a new run will use.
 * Owns state: the text currently shown (interface state only, never saved).
 * Public API: createControlHints(host, data) -> { update(snapshot, touch) }
 * Depends on: core/control-mode, core/run-status, rules/perception, rules/queries
 *
 * Hidden while the story overlay uses the same place, and in a running autopilot demo.
 */
import { CONTROL_MODE } from "../core/control-mode.js";
import { RUN_STATUS } from "../core/run-status.js";
import { AUTOPILOT_ROUTE } from "../rules/constants.js";
import { canPerceive } from "../rules/perception.js";
import { getActiveDialogue, getEncounterView, getFightActions, getInteractionPrompt, getObjective, isResultStage } from "../rules/queries.js";

/**
 * @param {HTMLElement} host Element inside the stage.
 * @param {object} data Frozen game data.
 */
export function createControlHints(host, data) {
  const text = data.text.hints;
  let shown = null;

  /**
   * @param {{ state: object, runStatus: string, controlMode: string }} snapshot
   * @param {boolean} touch Whether to name the touch controls instead of the keys.
   */
  function update(snapshot, touch) {
    const line = describe(snapshot, touch);
    if (line === shown) return;
    shown = line;
    host.textContent = line;
    host.hidden = line === "";
  }

  function describe({ state, runStatus, controlMode, autopilotRoute }, touch) {
    const keys = touch ? text.touchKeys : text.keys;
    const manual = controlMode === CONTROL_MODE.MANUAL;
    if (runStatus === RUN_STATUS.NOT_STARTED) return manual ? keys : autopilotRoute === AUTOPILOT_ROUTE.FULL ? text.autopilotFull : text.autopilot;
    if (!manual || getActiveDialogue(state, data) || isResultStage(state, data)) return "";
    if (runStatus === RUN_STATUS.PAUSED) return touch ? text.touchPaused : text.paused;
    if (getEncounterView(state, data)?.status === "active") return `${touch ? text.touchCombat : text.combat}${touch ? "" : describeActions(getFightActions(state, data))}`;
    const prompt = getInteractionPrompt(state, data);
    const perceive = !touch && canPerceive({ story: state, world: state.world, player: state.player }, data) ? `${text.perceive}　` : "";
    if (prompt) return `${touch ? "" : `${text.interactKey} `}${text.interact[prompt.kind]}：${prompt.name}${perceive && `　${text.perceive}`}`;
    const objective = getObjective(state, data);
    return `${objective ? `${text.objective}：${objective.label}　` : ""}${perceive}${keys}`;
  }

  function describeActions({ skill, item }) {
    const parts = [];
    if (skill) parts.push(`K ${skill.name}${skill.ready ? "" : text.coolingDown}`);
    if (item) parts.push(`Q ${item.name} ×${item.count}`);
    return parts.map((part) => ` · ${part}`).join("");
  }

  return Object.freeze({ update });
}
