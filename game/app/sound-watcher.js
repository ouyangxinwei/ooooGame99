/**
 * @module app/sound-watcher
 * Responsibility: what the player hears without a rule event (0173), found by watching the snapshots: steps
 *   while walking, windows opening and closing, how near the closest running water is
 *   and what is always heard in an area (0179).
 * Owns state: the last position and window seen (never GameState).
 * Public API: createSoundWatcher(data) -> { observe(snapshot, windowDepth) -> { events, levels } },
 *   getWaterDistance(state, data)
 * Depends on: core/run-status, core/sound-event, rules/queries
 */
import { RUN_STATUS } from "../core/run-status.js";
import { SOUND_EVENT } from "../core/sound-event.js";
import { getArea, getPlayer, isDecorShown } from "../rules/queries.js";

const STRIDE = 26;
// A longer way in one frame was a change of place, not a step.
const JUMP = 24;
// On a fast screen the player stands still for a frame or two between logic steps; this many are a real stop.
const STILL_FRAMES = 20;

/**
 * @param {object} data Frozen game data.
 * @returns {{ observe: (snapshot: object, windowDepth: number) => { events: object[], levels: Record<string, number> } }}
 */
export function createSoundWatcher(data) {
  let last = null;
  let walked = 0;
  let still = 0;
  let depth = null;

  /**
   * @param {object} snapshot The controller's snapshot.
   * @param {number} windowDepth 0 while the game is played, more for every window over another.
   * @returns {{ events: object[], levels: object }} levels: loop id -> 0 to 1.
   */
  function observe({ state, runStatus }, windowDepth) {
    const events = [];
    if (depth !== null && windowDepth !== depth) events.push({ type: windowDepth > depth ? SOUND_EVENT.WINDOW_OPENED : SOUND_EVENT.WINDOW_CLOSED, context: {} });
    depth = windowDepth;
    const running = runStatus === RUN_STATUS.RUNNING;
    const area = getArea(state, data);
    const player = getPlayer(state);
    const moved = last?.areaId === area?.id ? Math.hypot(player.x - last.x, player.y - last.y) : 0;
    last = { areaId: area?.id, x: player.x, y: player.y };
    if (running && moved > 0 && moved < JUMP) {
      walked += moved;
      if (walked >= STRIDE) {
        walked = 0;
        events.push({ type: SOUND_EVENT.STEP, context: { ground: area.ground === "ruins" ? "stone" : "earth" } });
      }
    }
    still = moved === 0 ? still + 1 : 0;
    if (still >= STILL_FRAMES) walked = STRIDE / 2;
    const playing = running && windowDepth === 0;
    const distance = playing ? getWaterDistance(state, data) : Infinity;
    const levels = {};
    for (const loop of Object.values(data.soundLoops)) {
      const heard = playing && (!loop.whenFlag || state.flags[loop.whenFlag] === true);
      levels[loop.id] = loop.areas ? (heard && loop.areas[area?.id]) || 0 : Math.max(0, 1 - distance / loop.range) ** 2;
    }
    return { events, levels };
  }

  return Object.freeze({ observe });
}

/** From the player to the nearest water that is drawn now; Infinity without any. */
export function getWaterDistance(state, data) {
  const area = getArea(state, data);
  const { x, y } = getPlayer(state);
  let nearest = Infinity;
  for (const item of [...(area?.decor ?? []), ...(area?.backdropDecor ?? [])]) {
    if ((item.kind !== "water" && item.kind !== "shallowwater") || !isDecorShown(item, state.flags)) continue;
    // A bed of water lies flat along the map, so its outer rectangle is close enough for the ear.
    const { left, top, right, bottom } = getBounds(item);
    nearest = Math.min(nearest, Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom)));
  }
  return nearest;
}

function getBounds({ x, y, w, h, points }) {
  if (!points) return { left: x, top: y, right: x + w, bottom: y + h };
  const xs = points.map(([px]) => px);
  const ys = points.map(([, py]) => py);
  return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
}
