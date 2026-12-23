/**
 * @module render/guardian-figure
 * Responsibility: draw the old waterway guardian by the program (0167), until there is a picture: a stone
 *   body wrapped in roots around a core, its poses in the fight, and where it stands after it has stopped. A boss with
 *   another body (render/gatekeeper-figure, render/overflow-figure) gives its own style: { getPose, stopped, drawBody }.
 * Owns state: the guardian last seen and when it stopped or changed, for its walk aside and the falling
 *   stones (presentation only, never saved).
 * Public API: GUARDIAN_HEIGHT, createGuardianFigure(style?) -> { handleEvents(events), draw(context, enemy, status, now), drawStopped(context, place, now) }
 * Depends on: rules/constants
 *
 * Everything shown follows the encounter view; it never decides a hit.
 */
import { RULE_EVENT } from "../rules/constants.js";

export const GUARDIAN_HEIGHT = 58;

const COLORS = Object.freeze({
  shadow: "rgba(18, 20, 16, 0.4)",
  stone: "#a39d8c",
  stoneDark: "#6f6a5d",
  edge: "#2d2a24",
  mark: "#d07a2c",
  root: "#4a3423",
  rootTight: "#6b4527",
  core: "#4d6e78",
  coreOpen: "#c9f6ff",
  coreGlow: "159, 227, 245",
  flash: "#ffffff",
  dust: "#c4bba4",
  // Its second form: roots off one side, the stone beneath burnt dark.
  stoneLater: "#8f7768",
  stoneLaterDark: "#574a45",
});
const FACING_SIDE = Object.freeze({ east: 1, west: -1, north: -1, south: 1 });
const STEP_ASIDE_MS = 1600;
const STONES_MS = 900;
const FEET_BELOW = 14;

/**
 * @param {object} [style] What the figure of one boss looks like; the guardian of chapter 1 by default.
 * @returns {object} Draws the boss, also when it steps aside or falls apart after the fight.
 */
export function createGuardianFigure(style = GUARDIAN) {
  let last = null;
  let stoppedAt = null;
  let lateAt = null;
  let won = false;
  // Where its last attack down a strip went, and how far: it outlasts the marked strip while the arms come back.
  let lane = null;

  /** Only a fight won on this page is followed by the walk aside; after loading a save it just stands. */
  function handleEvents(events) {
    if (events.some(({ type }) => type === RULE_EVENT.ENCOUNTER_COMPLETED)) won = true;
  }

  /** @param {object} enemy One of the encounter view's enemies. @param {string} status The view's status. */
  function draw(context, enemy, status, now) {
    if (status === "active") {
      if (enemy.late && last && !last.late) lateAt = now;
      last = enemy;
      if (enemy.telegraph?.length) lane = enemy.telegraph;
    } else {
      last = null;
      lateAt = null;
    }
    stoppedAt = null;
    won = false;
    style.drawBody(context, enemy.x, enemy.y, style.getPose(enemy, now, lane?.front), lane?.length);
    if (lateAt !== null && now - lateAt < STONES_MS) drawStones(context, enemy, (now - lateAt) / STONES_MS);
  }

  /** After the fight: it drags itself from where it fell to its place, once, and stands there. */
  function drawStopped(context, place, now) {
    if (last && won) stoppedAt = { from: last, start: now };
    last = null;
    won = false;
    const p = stoppedAt ? Math.min(1, (now - stoppedAt.start) / STEP_ASIDE_MS) : 1;
    const from = stoppedAt?.from ?? place;
    const x = from.x + (place.x - from.x) * p;
    const y = from.y + (place.y - from.y) * p;
    if (p === 1) stoppedAt = null;
    style.drawBody(context, x, y, { ...style.stopped, glow: 0.35 * (1 - p), settled: p });
  }

  return Object.freeze({ handleEvents, draw, drawStopped });
}

// arm: 0 hangs, -1 raised over the head, 1 rammed into the ground. open: how far the roots have let go.
const REST = Object.freeze({ dx: 0, side: 1, sink: 0, tilt: 0, armLeft: 0, armRight: 0, open: 0, glow: 0, tight: 0, flash: false, guarding: false, form: 0 });

const GUARDIAN = Object.freeze({ getPose: getGuardianPose, stopped: { ...REST, sink: 0.18, open: 1, tilt: 0.05, armLeft: 0.9, armRight: 0.9 }, drawBody });

/** The pose for one moment of the fight. */
export function getGuardianPose(enemy, now) {
  const p = enemy.phaseProgress;
  const quake = enemy.attackId === "quake";
  const pose = { ...REST, side: FACING_SIDE[enemy.facing] ?? 1, glow: enemy.late || enemy.form ? 0.45 : 0.1, form: enemy.form ?? 0, flash: enemy.flashing, guarding: enemy.guarding };
  if (enemy.phase === "idle") {
    pose.sink = 0.03 + 0.015 * Math.sin(now / 700);
  } else if (enemy.phase === "approach") {
    pose.tilt = Math.sin(now / 220) * 0.05;
    pose.armLeft = Math.sin(now / 220) * 0.15;
    pose.armRight = -pose.armLeft;
  } else if (enemy.phase === "change") {
    // It sinks together, shakes and rises again.
    pose.sink = 0.3 * Math.sin(Math.PI * Math.min(1, p * 1.2));
    pose.tight = 1 - p;
    pose.dx = Math.sin(now / 18) * 2.5 * (1 - p);
    pose.glow = p;
  } else if (enemy.phase === "windup" && enemy.attackId === "sweep") {
    // Both arms drawn back to one side.
    pose.armRight = -0.45 * Math.min(1, p * 1.5);
    pose.armLeft = -0.45 * Math.min(1, p * 1.5);
    pose.tilt = -0.2 * pose.side * p;
    pose.dx = p > 0.7 ? Math.sin(now / 20) * 1.2 : 0;
  } else if (enemy.phase === "strike" && enemy.attackId === "sweep") {
    pose.armRight = 0.6;
    pose.armLeft = 0.6;
    pose.tilt = 0.24 * pose.side;
  } else if (enemy.phase === "windup" && quake) {
    pose.sink = 0.28 * p;
    pose.tight = p;
    pose.dx = p > 0.6 ? Math.sin(now / 20) * 1.4 : 0;
  } else if (enemy.phase === "windup") {
    pose.armRight = -Math.min(1, p * 1.5);
    pose.tilt = -0.1 * pose.side * p;
    pose.dx = p > 0.7 ? Math.sin(now / 20) * 1.2 : 0;
  } else if (enemy.phase === "strike") {
    pose.tight = quake ? 1 : 0;
    pose.sink = quake ? 0.05 : 0.1;
    pose.armRight = quake ? 0 : 1;
    pose.tilt = quake ? 0 : 0.14 * pose.side;
  } else if (enemy.phase === "swept") {
    // Knocked off its feet: the roots have let go of the core.
    pose.open = 1;
    pose.glow = 1;
    pose.sink = 0.2;
    pose.armLeft = 0.6;
    pose.armRight = 0.6;
  } else if (enemy.phase === "recovery") {
    pose.open = 1;
    pose.glow = 1;
    pose.sink = 0.12;
    pose.armRight = quake ? 0.4 : 1;
    pose.armLeft = quake ? 0.4 : 0;
    pose.tilt = quake ? 0 : 0.12 * pose.side;
  }
  if (enemy.flashing) pose.dx += Math.sin(now / 14) * 2;
  return pose;
}

function drawBody(context, x, y, pose) {
  const feet = y + FEET_BELOW;
  context.save();
  context.fillStyle = COLORS.shadow;
  context.beginPath();
  context.ellipse(x, feet, 27, 8, 0, 0, Math.PI * 2);
  context.fill();
  context.translate(x + pose.dx, feet);
  context.rotate(pose.tilt);
  context.scale(1, 1 - pose.sink);
  context.lineWidth = 2;
  context.lineJoin = "round";
  context.strokeStyle = COLORS.edge;
  const later = pose.form > 0;
  const stone = pose.flash ? COLORS.flash : later ? COLORS.stoneLater : COLORS.stone;
  const dark = later ? COLORS.stoneLaterDark : COLORS.stoneDark;
  if (later) drawSpikes(context, dark);
  drawArm(context, -pose.side, pose.armLeft, dark);
  // Legs, trunk and head of cut stone.
  for (const [bx, by, w, h, fill] of [[-15, -12, 11, 12, dark], [4, -12, 11, 12, dark], [-19, -46, 38, 35, stone], [-9, -GUARDIAN_HEIGHT, 18, 12, stone]]) {
    context.fillStyle = fill;
    context.fillRect(bx, by, w, h);
    context.strokeRect(bx, by, w, h);
  }
  // The maintenance mark: an upkeeper of the waterway, not a monster.
  context.strokeStyle = COLORS.mark;
  context.beginPath();
  context.moveTo(-5, -GUARDIAN_HEIGHT + 6);
  context.lineTo(5, -GUARDIAN_HEIGHT + 6);
  context.stroke();
  drawCore(context, pose);
  drawRoots(context, pose);
  drawArm(context, pose.side, pose.armRight, stone);
  if (pose.guarding) drawGuard(context);
  context.restore();
}

/** Broken stone standing up from the shoulders: the outline tells the forms apart, not the colour alone. */
function drawSpikes(context, fill) {
  context.fillStyle = fill;
  for (const [x, lean, height] of [[-17, -7, 20], [-9, -3, 13], [9, 3, 13], [17, 7, 20]]) {
    context.beginPath();
    context.moveTo(x - 5, -44);
    context.lineTo(x + lean, -44 - height);
    context.lineTo(x + 5, -44);
    context.closePath();
    context.fill();
    context.stroke();
  }
}

function drawArm(context, side, arm, fill) {
  const shoulder = { x: side * 20, y: -40 };
  // From hanging (straight down) to over the head, or slanted forward into the ground.
  const angle = arm < 0 ? Math.PI / 2 + arm * Math.PI * 0.95 : Math.PI / 2 - arm * 0.55;
  const length = arm > 0 ? 30 + arm * 10 : 28;
  context.save();
  context.translate(shoulder.x, shoulder.y);
  context.scale(side, 1);
  context.rotate(angle);
  context.fillStyle = fill;
  context.strokeStyle = COLORS.edge;
  context.fillRect(0, -5, length - 10, 10);
  context.strokeRect(0, -5, length - 10, 10);
  context.fillRect(length - 12, -8, 14, 16);
  context.strokeRect(length - 12, -8, 14, 16);
  context.restore();
}

function drawCore(context, { open, glow }) {
  if (glow > 0) {
    context.fillStyle = `rgba(${COLORS.coreGlow}, ${0.45 * glow})`;
    context.beginPath();
    context.arc(0, -29, 13 + 4 * open, 0, Math.PI * 2);
    context.fill();
  }
  context.fillStyle = glow > 0.4 ? COLORS.coreOpen : COLORS.core;
  context.strokeStyle = COLORS.edge;
  context.beginPath();
  context.arc(0, -29, 7, 0, Math.PI * 2);
  context.fill();
  context.stroke();
}

// Strands across the core; they slide apart when it is open and swell before the quake.
function drawRoots(context, { open, tight }) {
  context.strokeStyle = tight > 0.4 ? COLORS.rootTight : COLORS.root;
  context.lineWidth = 3.5 + 2 * tight;
  const gap = 11 * open;
  context.beginPath();
  for (const [x, bend] of [[-5, 6], [0, -7], [5, 5]]) {
    const side = x === 0 ? 1 : Math.sign(x);
    context.moveTo(x * 2.5, -46);
    context.quadraticCurveTo(x + bend + side * gap, -30, x * 1.6 + side * gap * 0.6, -8);
  }
  context.moveTo(-19, -36 + gap * 0.6);
  context.quadraticCurveTo(0, -24 + gap * 1.4, 19, -34 + gap * 0.6);
  context.stroke();
  if (tight > 0) {
    // Roots pressed into the ground around its feet.
    context.beginPath();
    for (const x of [-26, -14, 14, 26]) {
      context.moveTo(x * 0.5, -6);
      context.lineTo(x * (0.6 + 0.6 * tight), 3);
    }
    context.stroke();
  }
}

// A blow on the roots: grey splinters and a dark cross, nothing like the white flash of a hit.
function drawGuard(context) {
  context.strokeStyle = COLORS.root;
  context.lineWidth = 6;
  context.beginPath();
  context.moveTo(-13, -42);
  context.lineTo(13, -16);
  context.moveTo(13, -42);
  context.lineTo(-13, -16);
  context.stroke();
  context.fillStyle = COLORS.dust;
  for (let i = 0; i < 6; i += 1) {
    const angle = i * 1.05 + 0.4;
    context.fillRect(Math.cos(angle) * 21 - 2, -29 + Math.sin(angle) * 21 - 2, 4, 4);
  }
}

function drawStones(context, { x, y }, p) {
  context.fillStyle = COLORS.stoneDark;
  for (let i = 0; i < 9; i += 1) {
    const delay = (i % 3) * 0.12;
    const fall = Math.min(1, Math.max(0, (p - delay) / 0.6));
    if (fall === 0) continue;
    const size = 4 + (i % 4) * 2;
    context.globalAlpha = 1 - Math.max(0, p - 0.7) / 0.3;
    context.fillRect(x - 64 + i * 16 - size / 2, y + 16 + (i % 2) * 10 - 110 * (1 - fall * fall), size, size);
  }
  context.globalAlpha = 1;
}
