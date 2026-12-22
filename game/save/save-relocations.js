/**
 * @module save/save-relocations
 * Responsibility: move the player of an old save when map geometry changed under it, so the save still
 *   loads and its route still leads on. The save structure is unchanged, so schemaVersion is not raised.
 * Owns state: none.
 * Public API: relocateSave(save) -> save (the same object when nothing applies; never mutates the input)
 * Depends on: none
 *
 * 0123 (game 0.1.13) moved the village (A01/A06) onto its background image. Checkpoint CH01-CP09 of
 * older versions now lies inside the ancient tree's bed. CH01-CP02 and CH01-CP08 saves still stand on
 * open ground with a clear way on, so they stay as saved, except a CP02 save further along the old
 * route R01 (migrated from schema 1), whose waypoint no longer exists.
 * These literals describe a frozen past change and stay as they are even if data/ changes later.
 */
const VILLAGE_MOVED_IN = 13;
const VILLAGE_SPOTS = Object.freeze({
  "CH01-CP02": { x: 386, y: 350, facing: "east", waypointIndex: 1, applies: (index) => index === 2 || index === 3 },
  "CH01-CP09": { x: 712, y: 256, facing: "south", waypointIndex: 3, applies: () => true },
});

/**
 * @param {object} save Save object of the current schema version, not yet validated.
 * @returns {object}
 */
export function relocateSave(save) {
  const minor = /^0\.1\.(\d+)$/.exec(typeof save.gameVersion === "string" ? save.gameVersion : "")?.[1];
  if (minor === undefined || Number(minor) >= VILLAGE_MOVED_IN) return save;
  const spot = Object.hasOwn(VILLAGE_SPOTS, save.checkpointId) ? VILLAGE_SPOTS[save.checkpointId] : null;
  const { player, autopilot } = save.state ?? {};
  // Anything malformed is left for validation to reject.
  if (!spot || !Number.isFinite(player?.x) || !Number.isFinite(player?.y) || !Number.isInteger(autopilot?.waypointIndex)) return save;
  if (!spot.applies(autopilot.waypointIndex)) return save;
  return {
    ...save,
    state: {
      ...save.state,
      player: { ...player, x: spot.x, y: spot.y, facing: spot.facing },
      autopilot: { ...autopilot, waypointIndex: spot.waypointIndex, bestDistance: null, stallSteps: 0 },
    },
  };
}
