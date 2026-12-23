/**
 * @module save/save-relocations
 * Responsibility: bring an old save in line with content that changed under it, so it still loads and
 *   leads on: positions on a moved map, and events added before one the save has already passed. The save
 *   structure is unchanged, so schemaVersion is not raised.
 * Owns state: none.
 * Public API: relocateSave(save) -> save (the same object when nothing applies; never mutates the input)
 * Depends on: none
 *
 * 0123 (game 0.1.13) moved the village (A01/A06) onto its background image. Checkpoint CH01-CP09 of
 * older versions now lies inside the ancient tree's bed. CH01-CP02 and CH01-CP08 saves still stand on
 * open ground with a clear way on, so they stay as saved, except a CP02 save further along the old
 * route R01 (migrated from schema 1), whose waypoint no longer exists.
 * 0167 (game 0.1.35) put the guardian (CH01-E018) and the branch board (CH01-E020) before the diversion
 * (CH01-E006). A save that has already diverted the water counts as past both, without their rewards.
 * 0168 (game 0.1.36) put the optional look at the canal into the A06 plan, two steps before the one of CH01-CP11.
 *
 * These literals describe a frozen past change and stay as they are even if data/ changes later.
 */
const VILLAGE_MOVED_IN = 13;
const VILLAGE_SPOTS = Object.freeze({
  "CH01-CP02": { x: 386, y: 350, facing: "east", waypointIndex: 1, applies: (index) => index === 2 || index === 3 },
  "CH01-CP09": { x: 712, y: 256, facing: "south", waypointIndex: 3, applies: () => true },
});

const DIVERSION_CHANGED_IN = 35;
const DIVERSION_EVENT = "CH01-E006";
const BEFORE_DIVERSION = Object.freeze({
  "CH01-E018": "ch01_a04_guardian_stopped",
  "CH01-E020": "ch01_a04_branch_board_raised",
});

const RETURN_PLAN_CHANGED_IN = 36;
const CHAPTER_DONE_STEP = Object.freeze({ checkpointId: "CH01-CP11", from: 6, to: 8 });

/**
 * @param {object} save Save object of the current schema version, not yet validated.
 * @returns {object}
 */
export function relocateSave(save) {
  const minor = /^0\.1\.(\d+)$/.exec(typeof save.gameVersion === "string" ? save.gameVersion : "")?.[1];
  if (minor === undefined) return save;
  let current = save;
  if (Number(minor) < VILLAGE_MOVED_IN) current = moveOutOfTree(current);
  if (Number(minor) < DIVERSION_CHANGED_IN) current = passDiversionSteps(current);
  if (Number(minor) < RETURN_PLAN_CHANGED_IN) current = moveChapterDoneStep(current);
  return current;
}

function moveChapterDoneStep(save) {
  const { checkpointId, from, to } = CHAPTER_DONE_STEP;
  if (save.checkpointId !== checkpointId || save.state?.autopilot?.stepIndex !== from) return save;
  return { ...save, state: { ...save.state, autopilot: { ...save.state.autopilot, stepIndex: to } } };
}

function passDiversionSteps(save) {
  const { events, flags } = save.state ?? {};
  if (events?.[DIVERSION_EVENT]?.status !== "completed" || !flags) return save;
  const added = { events: { ...events }, flags: { ...flags } };
  for (const [eventId, flagId] of Object.entries(BEFORE_DIVERSION)) {
    added.events[eventId] = { status: "completed" };
    added.flags[flagId] = true;
  }
  return { ...save, state: { ...save.state, ...added } };
}

function moveOutOfTree(save) {
  const spot = typeof save.checkpointId === "string" && Object.hasOwn(VILLAGE_SPOTS, save.checkpointId) ? VILLAGE_SPOTS[save.checkpointId] : null;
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
