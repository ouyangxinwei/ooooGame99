/**
 * @module render/core-guardian-figure
 * Responsibility: draw the boss of chapter 4 by the program (0206) until there is a picture: a stone pillar with orders
 *   cut into it and three whole rings round it. The second and third form each let a ring come
 *   to rest on the floor: first two blades of ring stand out of it, then water seeps up. In the fourth the last ring lies low and opens along the floor.
 * Owns state: none (render/guardian-figure keeps where it was last seen).
 * Public API: CORE_GUARDIAN
 * Depends on: render/overflow-figure, rules/geometry
 *
 * Everything shown follows the encounter view; it never decides a hit.
 */
import { FACING_VECTOR } from "../rules/geometry.js";
import { drawSpout } from "./overflow-figure.js";

const COLORS = Object.freeze({
  shadow: "rgba(18, 20, 16, 0.42)",
  edge: "#26282a",
  pillar: "#b4ae9c",
  pillarDark: "#7d7869",
  ring: "#8f959a",
  ringDark: "#5c6368",
  writing: "#d07a2c",
  writingLit: "#ffd98a",
  glow: "255, 214, 130",
  water: "#4f9fc4",
  flash: "#ffffff",
  spark: "#dff4ff",
});
const FEET_BELOW = 14;
const TAU = Math.PI * 2;
/** The three rings from the outer to the inner: half width, height above the feet, which way it turns. */
const RINGS = Object.freeze([{ r: 33, up: 24, way: 1 }, { r: 26, up: 38, way: -1 }, { r: 19, up: 52, way: 1 }]);
/** How far open the last ring lies on the floor: the safe middle of its attack. */
const HOOP = 54;

// lift: the outermost ring, 0 round the pillar, 1 over its top, -1 rammed down in front. blades: 0 drawn in, 1 standing out;
// back: held to one side; reach: how far they are pushed out. hoop: how far the last ring has opened along the floor.
// drop: the ring that is just coming to rest, 0 in its place, 1 on the floor. open: the writing lies bare and can be struck.
const REST = Object.freeze({ dx: 0, sink: 0, lift: 0, blades: 0, back: 0, reach: 0, hoop: 0, lit: 0, drop: null, bare: false, open: 0, seep: 0, turn: 0, form: 0, spout: null, front: [0, 1], flash: false, guarding: false });
const BLADES_FROM = 1;
const WATER_FROM = 2;
/** Form in which the last ring has sunk to the floor, and how high it lies there. */
const LOW_FROM = 3;
const LOW_UP = 7;

/** The pose for one moment of the fight. @param {{ dx: number, dy: number }} [aimed] Where its last push went. */
function getCoreGuardianPose(enemy, now, aimed) {
  const { phase, phaseProgress: p, attackId, form = 0, telegraph } = enemy;
  const pushes = attackId === "push" && ["windup", "strike", "recovery"].includes(phase);
  const pose = { ...REST, form, flash: enemy.flashing, guarding: enemy.guarding, front: aimed && pushes ? [aimed.dx, aimed.dy] : FACING_VECTOR[enemy.facing] ?? FACING_VECTOR.south };
  pose.turn = phase === "idle" ? 0 : now / 520;
  pose.blades = form === BLADES_FROM ? 0.6 : 0;
  pose.seep = form >= WATER_FROM ? 0.5 + 0.3 * Math.sin(now / 340) : 0;
  if (phase === "approach") pose.sink = 0.02 + 0.02 * Math.sin(now / 170);
  else if (phase === "change") {
    pose.dx = Math.sin(now / 18) * 2.5 * (1 - p);
    pose.drop = p;
    if (form === BLADES_FROM) pose.blades = 0.6 * p;
  } else if (phase === "windup") {
    const drawn = Math.min(1, p * 1.5);
    pose.dx = p > 0.7 ? Math.sin(now / 20) * 1.2 : 0;
    if (attackId === "slam") pose.lift = drawn;
    else if (attackId === "quake") pose.sink = 0.3 * p;
    else if (attackId === "sweep") Object.assign(pose, { blades: 1, back: drawn });
    else if (attackId === "push") Object.assign(pose, { blades: 1, reach: -0.5 * drawn });
    else if (attackId === "ring") Object.assign(pose, { hoop: drawn, lit: p });
    else Object.assign(pose, { sink: 0.14 * p, spout: telegraph && { x: telegraph.x, y: telegraph.y, radius: telegraph.radius, rise: 0, bubbles: p } });
  } else if (phase === "strike") {
    if (attackId === "slam") pose.lift = -1;
    else if (attackId === "quake") pose.sink = 0.02;
    else if (attackId === "sweep") Object.assign(pose, { blades: 1, back: -1 });
    else if (attackId === "push") Object.assign(pose, { blades: 1, reach: Math.min(1, p * 2 + 0.3) });
    else if (attackId === "ring") Object.assign(pose, { hoop: 1, lit: 1 });
    else Object.assign(pose, { sink: 0.14, spout: telegraph && { x: telegraph.x, y: telegraph.y, radius: telegraph.radius, rise: 1, bubbles: 1 } });
  } else if (phase === "recovery") {
    // The rings stand still, and the writing behind them lies open: only now can it be struck.
    Object.assign(pose, { open: 1, sink: 0.06, turn: 0 });
    if (attackId === "slam") pose.lift = -1;
    else if (attackId === "sweep") Object.assign(pose, { blades: 1, back: -1 });
    else if (attackId === "push") Object.assign(pose, { blades: 1, reach: Math.max(0, 1 - p * 1.3) });
    else if (attackId === "ring") pose.hoop = 1 - p;
  } else if (phase === "swept") Object.assign(pose, { open: 1, sink: 0.14, turn: 0 });
  if (enemy.flashing) pose.dx += Math.sin(now / 14) * 2;
  return pose;
}

export const CORE_GUARDIAN = Object.freeze({
  getPose: getCoreGuardianPose,
  // All its rings lie on the floor of the hall (the area draws them); the pillar stands, and gives no more orders.
  stopped: { ...REST, bare: true },
  drawBody,
});

/** @param {number} [length] How far a push reaches from its middle. */
function drawBody(context, x, y, pose, length = 0) {
  const paint = (colour) => (pose.flash ? COLORS.flash : colour);
  const feet = y + FEET_BELOW;
  const cx = x + pose.dx;
  context.save();
  context.lineJoin = "round";
  if (pose.seep > 0) drawSeep(context, x, feet, pose.seep);
  if (pose.spout) drawSpout(context, pose.spout);
  if (pose.hoop > 0) drawHoop(context, x, y, pose);
  context.fillStyle = COLORS.shadow;
  ellipse(context, x, feet, 26, 8);
  const rings = getRings(pose);
  const north = pose.front[1] < -0.3;
  if (north) drawBlades(context, cx, feet, pose, paint, length);
  for (const ring of rings) drawRing(context, cx, feet, ring, pose, paint, true);
  drawPillar(context, cx, feet, pose, paint);
  for (const ring of rings) drawRing(context, cx, feet, ring, pose, paint, false);
  if (!north) drawBlades(context, cx, feet, pose, paint, length);
  if (pose.guarding) drawClash(context, x, feet - 32);
  context.restore();
}

/** The rings still round it, and the one that is just dropping. The one that strikes leaves its place. */
function getRings({ form, drop, lift, hoop, sink, bare, front: [fx, fy] }) {
  if (bare) return [];
  const rings = RINGS.slice(Math.min(form, RINGS.length - 1)).map((ring) => ({ ...ring, x: 0, up: ring.up * (1 - sink), alpha: 1 }));
  if (lift > 0) rings[0].up += (74 - rings[0].up) * lift;
  if (lift < 0) Object.assign(rings[0], { x: fx * 26, up: 6 - fy * 16 });
  if (form >= LOW_FROM) rings[0].up += (LOW_UP - rings[0].up) * (drop ?? 1);
  if (hoop > 0) rings.pop();
  if (drop !== null && form > 0 && form < LOW_FROM) {
    const ring = RINGS[form - 1];
    rings.unshift({ ...ring, x: 0, up: ring.up * (1 - Math.min(1, drop * 2)), alpha: Math.min(1, 2 - 2 * drop) });
  }
  return rings;
}

/** One ring, seen from above its front: the half behind the pillar first, the half before it afterwards. */
function drawRing(context, x, feet, { r, up, way, x: aside, alpha }, { turn }, paint, behind) {
  const [cx, cy, ry] = [x + aside, feet - up, r * 0.36];
  const [from, to] = behind ? [Math.PI, TAU] : [0, Math.PI];
  context.globalAlpha = alpha;
  for (const [width, colour] of [[9, COLORS.edge], [6, paint(behind ? COLORS.ringDark : COLORS.ring)]]) {
    context.strokeStyle = colour;
    context.lineWidth = width;
    context.beginPath();
    context.ellipse(cx, cy, r, ry, 0, from, to);
    context.stroke();
  }
  // Notches show that it turns.
  context.fillStyle = COLORS.edge;
  for (let i = 0; i < 8; i += 1) {
    const angle = (((way * turn + (i * TAU) / 8) % TAU) + TAU) % TAU;
    if (angle > Math.PI === behind) context.fillRect(cx + Math.cos(angle) * r - 1, cy + Math.sin(angle) * ry - 3, 2, 6);
  }
  context.globalAlpha = 1;
}

/** A square pillar, whole and even on all sides, with three lines of writing: the three orders. */
function drawPillar(context, x, feet, { sink, open }, paint) {
  const top = feet - 64 * (1 - sink);
  context.lineWidth = 2;
  context.strokeStyle = COLORS.edge;
  context.fillStyle = paint(COLORS.pillarDark);
  context.fillRect(x - 14, feet - 8, 28, 8);
  context.strokeRect(x - 14, feet - 8, 28, 8);
  context.fillStyle = paint(COLORS.pillar);
  context.fillRect(x - 10, top, 20, feet - 8 - top);
  context.strokeRect(x - 10, top, 20, feet - 8 - top);
  context.fillStyle = paint(COLORS.pillarDark);
  context.beginPath();
  context.moveTo(x - 12, top);
  context.lineTo(x, top - 9);
  context.lineTo(x + 12, top);
  context.closePath();
  context.fill();
  context.stroke();
  if (open > 0) {
    context.fillStyle = `rgba(${COLORS.glow}, ${0.5 * open})`;
    ellipse(context, x, (top + feet) / 2, 17, 26);
  }
  context.fillStyle = open > 0 ? COLORS.writingLit : COLORS.writing;
  for (let i = 0; i < 3; i += 1) context.fillRect(x - 6, top + 9 + i * 13 * (1 - sink), 12, 3);
}

/** Two pieces of ring on both sides: drawn back, swung round to the front, or together along the marked strip. */
function drawBlades(context, x, feet, { blades, back, reach, front: [fx, fy] }, paint, length) {
  if (blades <= 0) return;
  if (reach > 0) {
    const far = 24 + Math.max(0, length - 40) * reach;
    for (const side of [-1, 1]) {
      const [ox, oy] = [-fy * side * 9, fx * side * 9];
      line(context, COLORS.edge, 11, [x + fx * 12 + ox, feet - 20 + fy * 12 + oy], [x + fx * far + ox, feet - 20 + fy * far + oy]);
      line(context, paint(COLORS.ring), 7, [x + fx * 12 + ox, feet - 20 + fy * 12 + oy], [x + fx * far + ox, feet - 20 + fy * far + oy]);
    }
    return;
  }
  for (const side of [-1, 1]) {
    // back 1: both behind it; -1: both have swept to the front.
    const angle = Math.atan2(fy, fx) + side * (Math.PI / 2 + 0.7 * back);
    const out = 20 + 16 * blades + 10 * Math.min(0, reach);
    const tip = [x + Math.cos(angle) * out, feet - 24 + Math.sin(angle) * out * 0.7];
    const root = [x + Math.cos(angle) * 12, feet - 24 + Math.sin(angle) * 8];
    line(context, COLORS.edge, 11, root, tip);
    line(context, paint(COLORS.ring), 7, root, tip);
  }
}

/** The last ring opened along the floor. Outside of it the floor will light up, inside it stays dark. */
function drawHoop(context, x, y, { hoop, lit }) {
  const r = 20 + (HOOP - 20) * hoop;
  for (const [width, colour] of [[10, COLORS.edge], [6, lit > 0.5 ? COLORS.writingLit : COLORS.ring]]) {
    context.strokeStyle = colour;
    context.lineWidth = width;
    context.beginPath();
    context.ellipse(x, y, r, r, 0, 0, TAU);
    context.stroke();
  }
}

/** Water between the stones round its foot. */
function drawSeep(context, x, feet, strength) {
  context.fillStyle = COLORS.water;
  context.globalAlpha = 0.55 * strength + 0.2;
  for (const [dx, dy, r] of [[-26, -2, 9], [22, 3, 11], [-6, 8, 13], [30, -9, 6], [-34, 8, 5]]) ellipse(context, x + dx, feet + dy, r, r * 0.4);
  context.globalAlpha = 1;
}

/** A blow that does not get through: short white strokes, nothing like the flash of a hit. */
function drawClash(context, x, y) {
  for (let i = 0; i < 8; i += 1) {
    const angle = i * (Math.PI / 4) + 0.3;
    line(context, COLORS.spark, 2.5, [x + Math.cos(angle) * 22, y + Math.sin(angle) * 22], [x + Math.cos(angle) * 31, y + Math.sin(angle) * 31]);
  }
}

function line(context, colour, width, [ax, ay], [bx, by]) {
  context.strokeStyle = colour;
  context.lineWidth = width;
  context.beginPath();
  context.moveTo(ax, ay);
  context.lineTo(bx, by);
  context.stroke();
}

function ellipse(context, x, y, rx, ry) {
  context.beginPath();
  context.ellipse(x, y, rx, ry, 0, 0, TAU);
  context.fill();
}
