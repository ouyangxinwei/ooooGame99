/**
 * @module rules/checkpoints
 * Responsibility: decide when the player reaches a checkpoint trigger.
 * Owns state: none (pure functions).
 * Public API: findReachedCheckpoint(state, previousPlayer, player, data) -> checkpoint | null, isInsideRect(x, y, rect)
 * Depends on: none
 *
 * Save-safety constraint (standard 7.6): a checkpoint reached here is saveable only because 0030 has no
 * multi-step events. When events that span several logic steps are added, rules must report such a
 * checkpoint as not saveable while an event is in progress, so a save never captures half an event.
 */

/**
 * @param {number} x
 * @param {number} y
 * @param {{ x: number, y: number, w: number, h: number }} rect
 * @returns {boolean} True when the point is inside the rect (left/top inclusive, right/bottom exclusive).
 */
export function isInsideRect(x, y, rect) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

/**
 * The first checkpoint (in data order) of the current area whose trigger contains the player's centre,
 * whose requiresFlags (0036) are all set, and which is not the current checkpoint unless the player has
 * just walked into it again. Once its untilFlag is set a checkpoint is no longer reached. A checkpoint
 * whose flags are missing is not reached at all, so it is reached (and saved) later, once they are set:
 * e.g. CH01-CP05 touched before the forest encounter is won.
 * @param {{ progress: object, flags?: object }} state GameState before this step's progress changes.
 * @param {{ x: number, y: number }} previousPlayer Player position before this logic step.
 * @param {{ x: number, y: number }} player Player position at the end of this logic step.
 * @param {object} data Frozen game data.
 * @returns {object|null}
 */
export function findReachedCheckpoint(state, previousPlayer, player, data) {
  const { areaId, checkpointId } = state.progress;
  for (const checkpoint of Object.values(data.checkpoints)) {
    if (
      checkpoint.trigger &&
      checkpoint.areaId === areaId &&
      (checkpoint.id !== checkpointId || !isInsideRect(previousPlayer.x, previousPlayer.y, checkpoint.trigger)) &&
      (checkpoint.requiresFlags ?? []).every((flagId) => state.flags?.[flagId] === true) &&
      state.flags?.[checkpoint.untilFlag] !== true &&
      isInsideRect(player.x, player.y, checkpoint.trigger)
    ) {
      return checkpoint;
    }
  }
  return null;
}
