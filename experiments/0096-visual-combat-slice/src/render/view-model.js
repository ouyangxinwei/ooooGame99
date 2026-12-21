/**
 * @module render/view-model
 * Responsibility: map the read-only rule state to what each actor should look like: manifest actor
 *   key, animation action, facing, time in that action, depth order and invulnerability blink.
 * Owns state: none (pure).
 * Public API: actorVisuals(state, config) -> Array<ActorVisual>
 * Depends on: rules/slice-state (constants only)
 *
 * This is the only place that knows how rule phases become animation names, so replacing art never
 * touches rules, and changing rules never needs new art IDs.
 */
import { MONSTER_AI, PLAYER_ACTION } from "../rules/slice-state.js";

const STEP_SECONDS = 1 / 60;

const MONSTER_ACTION = Object.freeze({
  [MONSTER_AI.IDLE]: "idle",
  [MONSTER_AI.CHASE]: "walk",
  [MONSTER_AI.WINDUP]: "attack",
  [MONSTER_AI.STRIKE]: "attack",
  [MONSTER_AI.RECOVER]: "idle",
  [MONSTER_AI.HURT]: "hit",
  [MONSTER_AI.DEAD]: "death",
});

/**
 * @typedef {{ id: "player"|"monster", actorKey: string, action: string, facing: string,
 *   elapsedSeconds: number, x: number, y: number, blinkHidden: boolean }} ActorVisual
 */

/**
 * @param {object} state Slice rule state.
 * @param {object} config SLICE_CONFIG (monster timing for the attack clip offset).
 * @returns {ActorVisual[]} Sorted back to front (smaller y first).
 */
export function actorVisuals(state, config) {
  const { player, monster } = state;
  const type = config.monsterTypes[monster.typeId];
  const playerAction = player.action === PLAYER_ACTION.DEATH ? "death" : player.action;
  // Blink while invulnerable after a hit, but not during the hit pose itself (it has its own flash frame).
  const blinkHidden = player.invulnSteps > 0 && player.action !== PLAYER_ACTION.HIT
    && player.action !== PLAYER_ACTION.DEATH && Math.floor(player.invulnSteps / 4) % 2 === 1;
  const monsterSteps = monster.ai === MONSTER_AI.STRIKE ? type.windupSteps + monster.aiSteps : monster.aiSteps;
  const visuals = [
    {
      id: "player",
      actorKey: "actor.player",
      action: playerAction,
      facing: player.facing,
      elapsedSeconds: player.actionSteps * STEP_SECONDS,
      x: player.x,
      y: player.y,
      blinkHidden,
    },
    {
      id: "monster",
      actorKey: `actor.${monster.typeId}`,
      action: MONSTER_ACTION[monster.ai],
      facing: monster.facing,
      elapsedSeconds: monsterSteps * STEP_SECONDS,
      x: monster.x,
      y: monster.y,
      blinkHidden: false,
    },
  ];
  return visuals.sort((a, b) => a.y - b.y);
}
