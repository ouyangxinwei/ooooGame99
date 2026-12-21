/**
 * @module rules/slice-step
 * Responsibility: one fixed logic step of the 0096 slice: player, then monster, then scene exits.
 * Owns state: none (pure; returns a new state and the step's events).
 * Public API: INTENT_TYPES, stepSlice(state, intents, config) -> { state, events }
 * Depends on: rules/slice-state, rules/slice-combat, game/rules/checkpoints (isInsideRect)
 *
 * Intents use the formal intent shape ({ type: "move", dx, dy }) plus two slice-only types, "attack"
 * and "skill"; rules never know which device produced them (standard 5.2).
 */
import { isInsideRect } from "../../../../game/rules/checkpoints.js";
import { updateMonster, updatePlayer } from "./slice-combat.js";
import { OUTCOME, PLAYER_ACTION, SLICE_EVENT } from "./slice-state.js";

export const INTENT_TYPES = Object.freeze(["move", "attack", "skill"]);

/**
 * @param {object} state Current slice state (read-only, may be deep-frozen).
 * @param {Array<{type: string}>} intents This step's intents, in the order they were produced.
 * @param {object} config Frozen SLICE_CONFIG.
 * @returns {{ state: object, events: object[] }} A step requested by a pending scene change is a no-op:
 *   app/ owns the change and replaces the whole state once the next scene's assets are ready.
 * @throws {Error} For an intent type that is not in INTENT_TYPES.
 */
export function stepSlice(state, intents, config) {
  for (const intent of intents) {
    if (!INTENT_TYPES.includes(intent.type)) {
      throw new Error(`Unknown slice intent type: ${intent.type}`);
    }
  }
  if (state.pendingSceneChange) {
    return { state, events: [] };
  }
  const afterPlayer = updatePlayer(state, intents, config);
  const mid = { ...state, player: afterPlayer.player, monster: afterPlayer.monster, outcome: afterPlayer.outcome };
  const afterMonster = updateMonster(mid, config);
  const next = {
    ...mid,
    step: state.step + 1,
    player: afterMonster.player,
    monster: afterMonster.monster,
    outcome: afterMonster.outcome,
  };
  const events = [...afterPlayer.events, ...afterMonster.events];

  // Scene exits work whether or not the monster is defeated, but never for a defeated player.
  if (next.outcome !== OUTCOME.DEFEAT && next.player.action !== PLAYER_ACTION.DEATH) {
    const exit = config.scenes[state.sceneId].exits.find((e) => isInsideRect(next.player.x, next.player.y, e.rect));
    if (exit) {
      next.pendingSceneChange = { toSceneId: exit.toSceneId };
      events.push({ type: SLICE_EVENT.SCENE_CHANGE_REQUESTED, from: state.sceneId, to: exit.toSceneId });
    }
  }
  return { state: next, events };
}
