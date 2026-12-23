/**
 * @module render/overflow-figure
 * Responsibility: draw the boss of chapter 3 by the program (0199) until there is a picture: mud, stones and broken
 *   fittings that water drags round a node. Dry and cracked in its first form, with a wave behind it in the second, with
 *   water bursting out of it in the third; a heap of stones afterwards. Also the pools beside its fields, whose water does the same.
 * Owns state: none (render/guardian-figure keeps where it was last seen).
 * Public API: OVERFLOW, POOL_STATES, drawSpout(context, spout), getPoolState(pools, view, flags), drawFormPools(context, pools, state, now)
 * Depends on: rules/geometry
 *
 * Everything shown follows the encounter view and the flags; it never decides a hit.
 */
import { FACING_VECTOR } from "../rules/geometry.js";

const COLORS = Object.freeze({
  shadow: "rgba(18, 20, 16, 0.42)",
  edge: "#2b241a",
  mud: "#7b6748",
  mudDark: "#5a4a33",
  mudWet: "#54503f",
  crack: "#3a3022",
  stone: "#a39d8c",
  stoneDark: "#6f6a5d",
  metal: "#77858c",
  water: "#4f9fc4",
  waterLight: "#bfe6f2",
  bed: "#4a3f2c",
  bare: "#d9b98a",
  flash: "#ffffff",
  spark: "#dff4ff",
});
const FEET_BELOW = 14;
const TAU = Math.PI * 2;

// lift: the stone in its grip, 0 at its side, 1 over the head, -1 on the ground. sink: how far it has settled. wave: the
// water behind it, 0..1. burst: water out of the top. bare: how far the mud has run off the stones. heap: 1 fallen apart.
const REST = Object.freeze({ dx: 0, sink: 0, lift: 0, wave: 0, burst: 0, bare: 0, heap: 0, front: [0, 1], form: 0, spout: null, flash: false, guarding: false, sway: 0 });

const RUSHING = new Set(["windup", "strike", "recovery"]);

/** The pose for one moment of the fight. @param {{ dx: number, dy: number }} [aimed] Where its last rush went. */
function getOverflowPose(enemy, now, aimed) {
  const { phase, phaseProgress: p, attackId, form = 0, telegraph } = enemy;
  const pose = { ...REST, form, flash: enemy.flashing, guarding: enemy.guarding, front: aimed && attackId === "rush" && RUSHING.has(phase) ? [aimed.dx, aimed.dy] : FACING_VECTOR[enemy.facing] ?? FACING_VECTOR.south, sway: Math.sin(now / 260) };
  pose.wave = form === 1 ? 0.45 + 0.1 * pose.sway : 0;
  pose.burst = form === 2 ? 0.35 + 0.35 * Math.sin(now / 330) : 0;
  if (phase === "approach") pose.sink = 0.05 + 0.04 * Math.sin(now / 170);
  else if (phase === "change") {
    pose.dx = Math.sin(now / 18) * 2.5 * (1 - p);
    pose.sink = 0.3 * Math.sin(Math.PI * p);
    if (form === 1) pose.wave = p * 0.8;
    else pose.burst = p;
  } else if (phase === "windup") {
    pose.dx = p > 0.7 ? Math.sin(now / 20) * 1.2 : 0;
    if (attackId === "slam") pose.lift = Math.min(1, p * 1.5);
    else if (attackId === "quake") pose.sink = 0.32 * p;
    else if (attackId === "rush") Object.assign(pose, { wave: 0.4 + 0.8 * p, sink: 0.12 * p });
    else Object.assign(pose, { sink: 0.2 * p, burst: 0.2, spout: telegraph && { x: telegraph.x, y: telegraph.y, radius: telegraph.radius, rise: 0, bubbles: p } });
  } else if (phase === "strike") {
    if (attackId === "slam") pose.lift = -1;
    else if (attackId === "quake") pose.sink = 0.02;
    else if (attackId === "rush") Object.assign(pose, { wave: 1.2, sink: 0.05 });
    else Object.assign(pose, { sink: 0.22, spout: telegraph && { x: telegraph.x, y: telegraph.y, radius: telegraph.radius, rise: 1, bubbles: 1 } });
  } else if (phase === "recovery") {
    // The mud has run off: only now the stones beneath can be struck.
    Object.assign(pose, { bare: 1, sink: 0.18, wave: pose.wave * 0.3, burst: 0, lift: attackId === "slam" ? -1 : -0.5 });
  } else if (phase === "swept") Object.assign(pose, { bare: 1, sink: 0.25, lift: -0.5 });
  if (enemy.flashing) pose.dx += Math.sin(now / 14) * 2;
  return pose;
}

export const OVERFLOW = Object.freeze({
  getPose: getOverflowPose,
  // It falls apart on the way: settled goes from 0 to 1 (render/guardian-figure).
  stopped: { ...REST, bare: 1, sink: 0.2, lift: -0.5, heap: 1 },
  drawBody,
});

function drawBody(context, x, y, pose) {
  const feet = y + FEET_BELOW;
  const heap = pose.heap * (pose.settled ?? 1);
  context.save();
  context.lineJoin = "round";
  if (pose.spout) drawSpout(context, pose.spout);
  context.fillStyle = COLORS.shadow;
  ellipse(context, x, feet, 29, 8);
  if (heap >= 1) {
    drawHeap(context, x, feet);
    context.restore();
    return;
  }
  const paint = (colour) => (pose.flash ? COLORS.flash : colour);
  if (pose.wave > 0) drawWave(context, x + pose.dx, feet, pose);
  context.translate(x + pose.dx, feet);
  context.scale(1 + 0.25 * pose.sink + 0.3 * heap, (1 - pose.sink) * (1 - 0.6 * heap));
  context.lineWidth = 2;
  context.strokeStyle = COLORS.edge;
  // The body: a mound, wider below, its outline never quite at rest.
  const wet = pose.form > 0;
  const lean = 3 * pose.sway;
  context.fillStyle = paint(wet ? COLORS.mudWet : COLORS.mudDark);
  mound(context, 27, 54, lean);
  context.fill();
  context.stroke();
  context.fillStyle = paint(COLORS.mud);
  mound(context, 21, 47, lean * 0.7);
  context.fill();
  // What it has gathered: stones and a piece of an old gate.
  for (const [sx, sy, r] of [[-12, -14, 7], [10, -11, 8], [-2, -30, 7], [12, -31, 5], [-13, -33, 5]]) stone(context, sx + lean * (-sy / 60), sy, r, paint);
  context.fillStyle = paint(COLORS.metal);
  context.save();
  context.translate(2, -44);
  context.rotate(-0.35);
  context.fillRect(-13, -4, 26, 7);
  context.strokeRect(-13, -4, 26, 7);
  context.restore();
  if (pose.form === 0) drawCracks(context);
  else drawRunnels(context, pose.sway);
  if (pose.bare > 0) {
    context.strokeStyle = COLORS.bare;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(0, -24, 13, 0, TAU);
    context.stroke();
  }
  if (pose.burst > 0) drawBurst(context, pose.burst, pose.sway);
  drawGrip(context, pose, paint);
  context.restore();
  if (pose.guarding) drawClash(context, x, feet - 28);
}

function mound(context, half, height, lean) {
  context.beginPath();
  context.moveTo(-half, 0);
  context.quadraticCurveTo(-half * 0.95, -height * 0.55, -half * 0.45 + lean, -height * 0.88);
  context.quadraticCurveTo(lean, -height * 1.08, half * 0.5 + lean, -height * 0.84);
  context.quadraticCurveTo(half * 1.02, -height * 0.5, half, 0);
  context.closePath();
}

/** The stone it strikes with, on an arm of mud. */
function drawGrip(context, { lift, front: [fx, fy] }, paint) {
  const side = fx < -0.3 ? -1 : 1;
  const at = lift >= 0 ? [side * (27 - 9 * lift), -22 - 40 * lift] : [side * (27 + 5 * lift) + fx * 14 * -lift, -22 - 18 * lift + fy * 10 * -lift];
  context.strokeStyle = COLORS.edge;
  context.lineWidth = 11;
  line(context, [side * 15, -32], at);
  context.strokeStyle = paint(COLORS.mud);
  context.lineWidth = 7;
  line(context, [side * 15, -32], at);
  context.lineWidth = 2;
  context.strokeStyle = COLORS.edge;
  stone(context, at[0], at[1], 10, paint);
}

/** Water that has gathered behind it, away from where it is going. */
function drawWave(context, x, feet, { wave, front: [fx, fy], sway }) {
  const [cx, cy] = [x - fx * 22, feet - 10 - fy * 12];
  const r = 17 + 11 * wave;
  context.fillStyle = COLORS.water;
  context.globalAlpha = 0.85;
  ellipse(context, cx, cy - 12 * wave, r, r * 0.8 + 6 * wave);
  context.globalAlpha = 1;
  context.strokeStyle = COLORS.waterLight;
  context.lineWidth = 2.5;
  for (let i = 0; i < 3; i += 1) {
    context.beginPath();
    context.arc(cx, cy - 12 * wave + 4 * i, r - 4 - 4 * i, Math.PI * 1.15 + 0.1 * sway, Math.PI * 1.85 + 0.1 * sway);
    context.stroke();
  }
}

/** Water that comes up out of the ground: bubbles first, then a column. Chapter 4's boss does the same. */
export function drawSpout(context, { x, y, radius, rise, bubbles }) {
  context.fillStyle = COLORS.waterLight;
  const count = Math.ceil(3 + 9 * bubbles);
  for (let i = 0; i < count; i += 1) {
    const angle = i * 2.4;
    const way = radius * 0.8 * Math.sqrt((i + 0.5) / count);
    ellipse(context, x + Math.cos(angle) * way, y + Math.sin(angle) * way * 0.8, 2 + 2 * bubbles * ((i % 3) / 2), 1.5 + 1.5 * bubbles * ((i % 3) / 2));
  }
  if (!rise) return;
  context.fillStyle = COLORS.water;
  context.globalAlpha = 0.8;
  ellipse(context, x, y, radius * 0.7, radius * 0.4);
  context.fillRect(x - 11, y - 46, 22, 46);
  ellipse(context, x, y - 46, 17, 9);
  context.globalAlpha = 1;
  context.fillStyle = COLORS.waterLight;
  context.fillRect(x - 5, y - 44, 3, 40);
  context.fillRect(x + 4, y - 38, 2, 34);
}

function drawBurst(context, strength, sway) {
  context.fillStyle = COLORS.water;
  for (const [x, lean] of [[-9, -1], [1, 0], [10, 1]]) {
    const height = 8 + 20 * strength;
    context.fillRect(x + sway, -46 - height, 5, height);
    ellipse(context, x + 2.5 + sway + lean * 2, -46 - height, 5, 3);
  }
}

function drawCracks(context) {
  context.strokeStyle = COLORS.crack;
  context.lineWidth = 1.5;
  for (const points of [[[-18, -4], [-12, -22], [-16, -34]], [[2, -3], [5, -19], [1, -24]], [[18, -5], [15, -22], [19, -28]]]) {
    context.beginPath();
    points.forEach(([x, y], index) => (index ? context.lineTo(x, y) : context.moveTo(x, y)));
    context.stroke();
  }
}

function drawRunnels(context, sway) {
  context.fillStyle = COLORS.water;
  for (const [x, y, h] of [[-18, -26, 24], [-5, -20, 19], [7, -38, 20], [17, -20, 18]]) context.fillRect(x + sway * 0.6, y, 2.5, h);
}

/** Where it lies in the end: nothing but stones, and the piece of the gate. */
function drawHeap(context, x, feet) {
  context.fillStyle = COLORS.mudDark;
  ellipse(context, x, feet - 2, 27, 7);
  context.lineWidth = 2;
  context.strokeStyle = COLORS.edge;
  for (const [sx, sy, r] of [[-15, -5, 8], [13, -5, 9], [-1, -7, 9], [-8, -15, 6], [7, -16, 7]]) stone(context, x + sx, feet + sy, r, (colour) => colour);
  context.fillStyle = COLORS.metal;
  context.fillRect(x - 4, feet - 25, 24, 6);
  context.strokeRect(x - 4, feet - 25, 24, 6);
}

/** A blow that does not get through: short white strokes, nothing like the flash of a hit. */
function drawClash(context, x, y) {
  context.strokeStyle = COLORS.spark;
  context.lineWidth = 2.5;
  for (let i = 0; i < 8; i += 1) {
    const angle = i * (Math.PI / 4) + 0.3;
    line(context, [x + Math.cos(angle) * 22, y + Math.sin(angle) * 22], [x + Math.cos(angle) * 31, y + Math.sin(angle) * 31]);
  }
}

/** By the form of the guardian while it stands, and what the water of a pool does in each state. */
export const POOL_STATES = Object.freeze(["dry", "leaning", "swelling"]);

/** @param {{ places: object[], after: Array<{ flag: string, state: string }> }} pools @param {object|null} view The encounter view. */
export function getPoolState(pools, view, flags) {
  if (view?.status === "active" || view?.status === "failed") return POOL_STATES[view.enemies[0]?.form ?? 0];
  return pools.after.findLast(({ flag }) => flags[flag] === true)?.state ?? POOL_STATES[0];
}

/** Pools of stone: dry, the water all to one side, rising and falling, or still at one height. */
export function drawFormPools(context, { places }, state, now) {
  places.forEach(({ x, y, w, h }, index) => {
    const [cx, cy, rx, ry] = [x + w / 2, y + h / 2, w / 2, h / 2];
    context.fillStyle = COLORS.edge;
    ellipse(context, cx, cy, rx, ry);
    context.fillStyle = COLORS.stone;
    ellipse(context, cx, cy, rx - 1.5, ry - 1.5);
    context.fillStyle = COLORS.bed;
    ellipse(context, cx, cy, rx - 8, ry - 7);
    if (state === "dry") {
      context.strokeStyle = COLORS.crack;
      context.lineWidth = 1.5;
      for (const [dx, dy] of [[-22, -3], [-4, 5], [14, -4]]) {
        line(context, [cx + dx, cy + dy], [cx + dx + 9, cy + dy - 6]);
        line(context, [cx + dx, cy + dy], [cx + dx + 8, cy + dy + 5]);
      }
      return;
    }
    const swell = 0.5 + 0.5 * Math.sin(now / 420 + index * 1.3);
    const level = { leaning: 0.62, swelling: 0.25 + 0.75 * swell, low: 0.5, full: 0.86 }[state];
    const aside = state === "leaning" ? (rx - 8) * (1 - level) : 0;
    context.fillStyle = COLORS.water;
    ellipse(context, cx + aside, cy, (rx - 8) * level, (ry - 7) * (state === "leaning" ? 0.95 : level));
    context.fillStyle = COLORS.waterLight;
    context.fillRect(cx + aside - 9 * level, cy - 4 * level, 16 * level, 1.5);
  });
}

function stone(context, x, y, r, paint) {
  context.fillStyle = paint(COLORS.stoneDark);
  context.beginPath();
  context.arc(x, y, r, 0, TAU);
  context.fill();
  context.stroke();
  context.fillStyle = paint(COLORS.stone);
  ellipse(context, x - r * 0.15, y - r * 0.2, r * 0.68, r * 0.6);
}

function line(context, [ax, ay], [bx, by]) {
  context.beginPath();
  context.moveTo(ax, ay);
  context.lineTo(bx, by);
  context.stroke();
}

function ellipse(context, x, y, rx, ry) {
  context.beginPath();
  context.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, TAU);
  context.fill();
}
