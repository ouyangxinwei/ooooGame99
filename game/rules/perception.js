/**
 * @module rules/perception
 * Responsibility: the perceive action (0168, sourceflow rules section 4.1): when it can be used, and how long
 *   the nearby water stays visible.
 * Owns state: none (pure functions over world.perception { stepsLeft }).
 * Public API: canPerceive({ story, world, player }, data) -> boolean, perceive({ story, world, player }, data) -> { world, events },
 *   revealWaterways(world, areaId, data) -> world, updatePerception(world) -> world, getPerceivedPaths(state, data)
 * Depends on: rules/checkpoints, rules/constants, rules/story, rules/visibility
 *
 * It only shows something: flags, quests and the player stay as they are, and a save never holds it
 * (save/save-codec). Whether the player has learned it follows from config.perception.learnedFlag.
 * An area can be perceived in when it has waterways { near, paths }: near is the rect to stand in, each path
 * { points, end, strength?, showWhenFlag?, showWhenAlso?, hideWhenFlag? } a line the water takes, end one of PATH_END;
 * strength "weak" or "uneven" only changes how clearly it is seen.
 */
import { isInsideRect } from "./checkpoints.js";
import { RULE_EVENT } from "./constants.js";
import { hasDialogueInProgress } from "./story.js";
import { isShown } from "./visibility.js";

/** How a perceived line ends: it flows on, breaks off, turns round and round, or hardly moves at all. */
export const PATH_END = Object.freeze({ FLOWS: "flows", BROKEN: "broken", SWIRLS: "swirls", STILL: "still" });

/** Whether a perceive intent would do something now. While the water is still visible it cannot be repeated. */
export function canPerceive({ story, world, player }, data) {
  const { waterways } = data.areas[story.progress.areaId];
  return (
    waterways !== undefined &&
    story.flags[data.config.perception.learnedFlag] === true &&
    !world.perception &&
    !world.encounter &&
    !hasDialogueInProgress(story.events) &&
    isInsideRect(player.x, player.y, waterways.near)
  );
}

/** Apply a perceive intent; where it cannot be used nothing happens at all. */
export function perceive(parts, data) {
  if (!canPerceive(parts, data)) return { world: parts.world, events: [] };
  const { areaId } = parts.story.progress;
  return {
    world: revealWaterways(parts.world, areaId, data),
    events: [{ type: RULE_EVENT.PERCEPTION_USED, level: "INFO", context: { areaId } }],
  };
}

/** The waterways of the area become visible, also by the first touch of the core. */
export function revealWaterways(world, areaId, data) {
  return data.areas[areaId].waterways ? { ...world, perception: { stepsLeft: data.config.perception.showSteps } } : world;
}

/** One logic step later; the same object while nothing is shown. */
export function updatePerception(world) {
  if (!world.perception) return world;
  const { perception, ...rest } = world;
  return perception.stepsLeft > 1 ? { ...rest, perception: { stepsLeft: perception.stepsLeft - 1 } } : rest;
}

/**
 * What is visible now, or null: the paths whose flags hold, and the steps since it began of all its steps.
 * @returns {null | { paths: object[], step: number, steps: number }}
 */
export function getPerceivedPaths(state, data) {
  const { perception } = state.world;
  const { waterways } = data.areas[state.progress.areaId];
  if (!perception || !waterways) return null;
  const { flags } = state;
  const paths = waterways.paths.filter((path) => isShown(path, flags));
  const steps = data.config.perception.showSteps;
  return { paths, step: steps - perception.stepsLeft, steps };
}
