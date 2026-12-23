/**
 * @module render/combat-sprites
 * Responsibility: the encounter on an area with a picture (0127): poses of the enemy sprite and of the
 *   player's attack, the swing, hit marks and the enemy's fall. The poses only follow the encounter view;
 *   they never decide a hit, and positions used by rules are not changed.
 * Owns state: the enemies last seen and when each fell, for the fall after they have left the state
 *   (presentation only, never saved).
 * Public API: getEnemyPose(enemy, now, procedural), getPlayerPose(fighter, facing, now, procedural),
 *   getPlayerActions(player, fighter), drawSwing(context, fighter, player), createEnemySprite() ->
 *   { handleEvents(events), draw(context, picture, enemy, now), update(view, now), drawFalls(context, getPicture, now, drawOther?) }
 * Depends on: render/asset-store, rules/constants, rules/geometry
 *
 * Which actions are moved here, and which only by the picture's own frames, is the "procedural" list of
 * the picture in data/assets.
 */
import { FACING_VECTOR } from "../rules/geometry.js";
import { RULE_EVENT } from "../rules/constants.js";
import { drawFrame, pickClip, pickFrame } from "./asset-store.js";

const FACING_ANGLE = Object.freeze({ east: 0, south: Math.PI / 2, west: Math.PI, north: -Math.PI / 2 });
const FALL_MS = 650;
// From this length to width on, a blow is a thrust.
const THRUST_RATIO = 1.5;
const COLORS = Object.freeze({
  shadow: "rgba(18, 24, 12, 0.38)",
  swing: "255, 246, 214",
  spark: "#fff3c4",
});
const ALL_ACTIONS = Object.freeze(["idle", "approach", "windup", "strike", "recovery", "attackWindup", "attackRecovery", "hit", "fall"]);
const REST = Object.freeze({ dx: 0, dy: 0, scaleX: 1, scaleY: 1, turn: 0 });

/**
 * @param {{ phase: string, phaseProgress: number, facing: string, flashing: boolean, x: number, y: number,
 *   telegraph: { x: number, y: number }|null }} enemy From the encounter view.
 * @param {number} now Milliseconds.
 * @param {string[]} [procedural] Actions moved by the program; the others stay in place.
 * @returns {{ dx, dy, scaleX, scaleY, turn }} Offset in units, scale about the feet, turn in radians.
 */
export function getEnemyPose(enemy, now, procedural = ALL_ACTIONS) {
  const p = enemy.phaseProgress;
  // It lunges towards the marked area, which is fixed when the windup starts.
  let [tx, ty] = FACING_VECTOR[enemy.facing] ?? [-1, 0];
  if (enemy.telegraph) {
    const length = Math.hypot(enemy.telegraph.x - enemy.x, enemy.telegraph.y - enemy.y) || 1;
    [tx, ty] = [(enemy.telegraph.x - enemy.x) / length, (enemy.telegraph.y - enemy.y) / length];
  }
  const pose = { ...REST };
  if (!procedural.includes(enemy.phase)) {
    // Its own frames show the whole movement.
  } else if (enemy.phase === "idle") {
    pose.scaleY = 1 + 0.025 * Math.sin(now / 420);
  } else if (enemy.phase === "approach") {
    pose.dy = -Math.abs(Math.sin(now / 130)) * 3;
    pose.turn = Math.sin(now / 130) * 0.07;
  } else if (enemy.phase === "windup") {
    // Rears up and away from the blow; trembles just before it.
    pose.dx = -tx * 6 * p + (p > 0.65 ? Math.sin(now / 18) * 1.2 : 0);
    pose.dy = -ty * 4 * p;
    pose.scaleX = 1 - 0.07 * p;
    pose.scaleY = 1 + 0.14 * p;
    pose.turn = -tx * 0.14 * p;
  } else if (enemy.phase === "strike") {
    pose.dx = tx * 15;
    pose.dy = ty * 11;
    pose.scaleX = 1.14;
    pose.scaleY = 0.88;
    pose.turn = tx * 0.2;
  } else if (enemy.phase === "recovery") {
    // Slides back and stays bent: the opening for a counter-attack.
    const back = Math.max(0, 1 - p * 2.5);
    pose.dx = tx * 15 * back;
    pose.dy = ty * 11 * back;
    pose.scaleX = 1.05;
    pose.scaleY = 0.9 + 0.02 * Math.sin(now / 160);
    pose.turn = tx * 0.2 * back;
  }
  if (enemy.flashing && procedural.includes("hit")) pose.dx += Math.sin(now / 14) * 2;
  return pose;
}

/**
 * @param {object|null|undefined} fighter The player's part of the encounter view.
 * @param {string} facing
 * @param {number} now Milliseconds.
 * @param {string[]} [procedural] Actions moved by the program; the others stay in place.
 * @returns {{ dx: number, dy: number, alpha: number }}
 */
export function getPlayerPose(fighter, facing, now, procedural = ALL_ACTIONS) {
  if (!fighter) return { dx: 0, dy: 0, alpha: 1 };
  const [fx, fy] = FACING_VECTOR[facing] ?? [1, 0];
  const p = fighter.attackProgress;
  let reach = 0;
  if (fighter.attackPhase === "windup" && procedural.includes("attackWindup")) reach = -3 * p;
  if (fighter.attackPhase === "recovery" && procedural.includes("attackRecovery")) reach = 8 * Math.max(0, 1 - p * 1.4);
  const shake = fighter.flashing && procedural.includes("hit") ? Math.sin(now / 14) * 2 : 0;
  // Blinks for as long as another blow would do nothing.
  const alpha = fighter.invulnerable && Math.floor(now / 70) % 2 === 0 ? 0.45 : 1;
  return { dx: fx * reach + shake, dy: fy * reach, alpha };
}

/**
 * What the player's picture should show, in order of preference.
 * @param {{ moving: boolean }} player
 * @param {object|null|undefined} fighter The player's part of the encounter view.
 * @returns {string[]}
 */
export function getPlayerActions(player, fighter) {
  const actions = [];
  if (fighter?.flashing) actions.push("hit");
  if (fighter?.attackPhase === "windup") actions.push("attackWindup");
  if (fighter?.attackPhase === "recovery") actions.push("attackRecovery");
  if (player.moving) actions.push("walk");
  return actions;
}

/**
 * The player's blow on the steps after the hit is judged, as large as the attack area: a narrow area is a
 * thrust, a wide one a crescent.
 */
export function drawSwing(context, fighter, player) {
  if (fighter?.attackPhase !== "recovery" || fighter.attackProgress > 0.75) return;
  const p = fighter.attackProgress / 0.75;
  const middle = FACING_ANGLE[player.facing] ?? 0;
  const { w, h } = fighter.attackRect;
  const [reach, width] = player.facing === "north" || player.facing === "south" ? [h, w] : [w, h];
  const { x, y } = player;
  if (reach > width * THRUST_RATIO) {
    drawThrust(context, { x, y, middle, reach: reach * Math.min(1, 0.6 + p), half: width / 2 }, p);
    return;
  }
  const spread = Math.asin(Math.min(1, width / 2 / reach));
  const from = middle - spread;
  const to = from + 2 * spread * Math.min(1, 0.45 + p * 1.4);
  context.fillStyle = `rgba(${COLORS.swing}, ${0.9 * (1 - p)})`;
  context.beginPath();
  context.arc(x, y, reach, from, to);
  context.arc(x + Math.cos(middle) * reach * 0.16, y + Math.sin(middle) * reach * 0.16, reach * 0.62, to, from, true);
  context.closePath();
  context.fill();
}

function drawThrust(context, { x, y, middle, reach, half }, p) {
  context.save();
  context.translate(x, y);
  context.rotate(middle);
  context.fillStyle = `rgba(${COLORS.swing}, ${0.9 * (1 - p)})`;
  context.beginPath();
  context.moveTo(8, -half * 0.35);
  context.lineTo(reach * 0.7, -half);
  context.lineTo(reach, 0);
  context.lineTo(reach * 0.7, half);
  context.lineTo(8, half * 0.35);
  context.closePath();
  context.fill();
  context.restore();
}

/**
 * Draws the enemies with a picture and remembers what of them only the picture shows, such as a fall.
 * @returns {object} The functions of the public API above.
 */
export function createEnemySprite() {
  // Of the running encounter, by their place in its list; falls: { enemy, start }.
  let last = new Map();
  let lastEncounterId = null;
  let falls = [];
  let wonEncounterId = null;

  /** Only a fight won on this page ends with a fall, not one left by loading a save. */
  function handleEvents(events) {
    for (const { type, context } of events) if (type === RULE_EVENT.ENCOUNTER_COMPLETED) wonEncounterId = context.encounterId;
  }

  function drawBody(context, picture, enemy, pose, { actions, now, progress, alpha = 1 }) {
    const { asset } = picture;
    const { width, height, feetBelow } = asset.draw;
    const [shadowX, shadowY] = asset.shadow ?? [width * 0.36, width * 0.11];
    const clip = pickClip(asset, actions, enemy.facing);
    const feet = enemy.y + feetBelow;
    context.save();
    context.fillStyle = COLORS.shadow;
    context.globalAlpha = alpha;
    context.beginPath();
    context.ellipse(enemy.x + pose.dx * 0.6, feet - 1, shadowX, shadowY, 0, 0, Math.PI * 2);
    context.fill();
    context.translate(enemy.x + pose.dx, feet + pose.dy);
    context.rotate(pose.turn);
    // A picture without a view for this side is mirrored, so that a turn can be seen.
    const mirrored = !clip.directed && enemy.facing === asset.mirrorFacing;
    context.scale(mirrored ? -pose.scaleX : pose.scaleX, pose.scaleY);
    drawFrame(context, picture, pickFrame(clip, now, progress), -width / 2, -height);
    context.restore();
  }

  /** @param {object} enemy One of the encounter view's enemies. */
  function draw(context, picture, enemy, now) {
    const { phase, phaseProgress, flashing } = enemy;
    const actions = flashing ? ["hit", phase] : [phase];
    drawBody(context, picture, enemy, getEnemyPose(enemy, now, picture.asset.procedural), { actions, now, progress: phaseProgress });
    if (flashing) drawSpark(context, enemy);
  }

  /**
   * Once per frame: an enemy seen fighting before and missing now has fallen. When the fight has ended
   * without being won, nobody has.
   * @param {object|null} view getEncounterView result.
   */
  function update(view, now) {
    const running = view?.status === "active" && view.id === lastEncounterId;
    if (last.size > 0 && !running && wonEncounterId !== lastEncounterId) falls = [];
    else {
      const standing = running ? view.enemies.map(({ index }) => index) : [];
      for (const [index, enemy] of last) if (!standing.includes(index)) falls.push({ enemy, start: now });
    }
    last = new Map((view?.status === "active" ? view.enemies : []).map((enemy) => [enemy.index, enemy]));
    if (view?.status === "active") {
      lastEncounterId = view.id;
      wonEncounterId = null;
    }
    falls = falls.filter(({ start }) => now - start < FALL_MS);
  }

  /**
   * @param {(enemy: object) => object|null} getPicture The loaded picture of an enemy.
   * @param {(enemy: object, progress: number) => void} [drawOther] For one without a picture.
   */
  function drawFalls(context, getPicture, now, drawOther = () => {}) {
    for (const fall of falls) {
      const picture = getPicture(fall.enemy);
      if (picture) drawFall(context, picture, fall, now);
      else drawOther(fall.enemy, (now - fall.start) / FALL_MS);
    }
  }

  /** The enemy sinks and bursts into pieces, or plays its fall clip. */
  function drawFall(context, picture, { enemy, start }, now) {
    const p = (now - start) / FALL_MS;
    if (!(picture.asset.procedural ?? []).includes("fall")) {
      drawBody(context, picture, enemy, REST, { actions: ["fall"], now, progress: p, alpha: Math.min(1, (1 - p) * 4) });
      return;
    }
    const actions = p < 0.2 ? ["hit", "fall"] : ["fall"];
    drawBody(context, picture, enemy, { ...REST, scaleX: 1 + 0.25 * p, scaleY: 1 - 0.75 * p }, { actions, now, progress: p, alpha: 1 - p });
    const debris = picture.asset.debris ?? [];
    if (debris.length === 0) return;
    context.save();
    context.globalAlpha = 1 - p;
    for (let i = 0; i < 14; i += 1) {
      const angle = i * 2.4;
      const distance = (10 + (i % 5) * 6) * Math.sqrt(p) * 1.4;
      context.fillStyle = debris[i % debris.length];
      context.beginPath();
      context.ellipse(enemy.x + Math.cos(angle) * distance, enemy.y - 14 + Math.sin(angle) * distance * 0.7 + 22 * p * p, 3.2, 1.7, angle + p * 5, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  return Object.freeze({ handleEvents, draw, update, drawFalls });
}

function drawSpark(context, { x, y }) {
  context.strokeStyle = COLORS.spark;
  context.lineWidth = 2;
  context.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const angle = (i * Math.PI) / 3 + 0.3;
    context.moveTo(x + Math.cos(angle) * 7, y - 14 + Math.sin(angle) * 7);
    context.lineTo(x + Math.cos(angle) * 15, y - 14 + Math.sin(angle) * 15);
  }
  context.stroke();
}
