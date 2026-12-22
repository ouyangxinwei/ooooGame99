/**
 * @module render/gatekeeper-figure
 * Responsibility: draw the gatekeeper of chapter 2 by the program (0192) until there is a picture: a machine of metal
 *   and stone with two gate plates for arms. In its second form the shell stands open and shows the turning wheel.
 * Owns state: none (render/guardian-figure keeps where it was last seen).
 * Public API: GATEKEEPER, getGatekeeperPose(enemy, now)
 * Depends on: none
 *
 * Everything shown follows the encounter view; it never decides a hit.
 */
const COLORS = Object.freeze({
  shadow: "rgba(18, 20, 16, 0.42)",
  edge: "#1f2327",
  metal: "#77858c",
  metalDark: "#4d5a61",
  stone: "#a39d8c",
  plate: "#8a7550",
  plateDark: "#5f5038",
  mark: "#d07a2c",
  hollow: "#22282b",
  wheel: "#c08a3a",
  wheelOpen: "#ffe2a0",
  glow: "255, 214, 130",
  flash: "#ffffff",
  spark: "#dff4ff",
});
const FACING = Object.freeze({ east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] });
const FEET_BELOW = 14;

// lift: how high a plate is held, from 0 (at its side) to 1 (over the head); -1 rammed down in front.
// back: both plates drawn back; close: both together in front; reach: how far they are pushed out, in units.
const REST = Object.freeze({ dx: 0, sink: 0, liftLeft: 0, liftRight: 0, back: 0, close: 0, reach: 0, front: [0, 1], open: 0, turn: 0, form: 0, flash: false, guarding: false });

/** The pose for one moment of the fight. @param {{ dx: number, dy: number }} [aimed] Where its last push went. */
export function getGatekeeperPose(enemy, now, aimed) {
  const { phase, phaseProgress: p, attackId, form = 0 } = enemy;
  const pose = { ...REST, form, flash: enemy.flashing, guarding: enemy.guarding, front: aimed && attackId === "push" ? [aimed.dx, aimed.dy] : FACING[enemy.facing] ?? FACING.south };
  // The wheel turns as long as it works, faster once the shell is open.
  pose.turn = now / (form > 0 ? 260 : 700);
  if (phase === "approach") pose.sink = 0.02 + 0.02 * Math.sin(now / 160);
  else if (phase === "change") {
    pose.dx = Math.sin(now / 18) * 2.5 * (1 - p);
    pose.open = p;
    pose.sink = 0.15 * Math.sin(Math.PI * p);
  } else if (phase === "windup") {
    const drawn = Math.min(1, p * 1.5);
    pose.dx = p > 0.7 ? Math.sin(now / 20) * 1.2 : 0;
    if (attackId === "slam") pose.liftRight = drawn;
    else if (attackId === "sweep") pose.back = drawn;
    else Object.assign(pose, { close: drawn, sink: 0.14 * drawn });
  } else if (phase === "strike") {
    if (attackId === "slam") pose.liftRight = -1;
    else if (attackId === "sweep") pose.back = -1;
    else Object.assign(pose, { close: 1, sink: 0.14, reach: Math.min(1, p * 2 + 0.3) });
  } else if (phase === "recovery") {
    pose.open = 1;
    pose.sink = 0.06;
    if (attackId === "slam") pose.liftRight = -1;
    else if (attackId === "sweep") pose.back = -1;
    // The plates are slow to come back: that is the opening.
    else Object.assign(pose, { close: 1, reach: Math.max(0, 1 - p * 1.3) });
  } else if (phase === "swept") Object.assign(pose, { open: 1, sink: 0.16, liftLeft: -0.6, liftRight: -0.6, turn: 0 });
  if (enemy.flashing) pose.dx += Math.sin(now / 14) * 2;
  return pose;
}

export const GATEKEEPER = Object.freeze({
  getPose: getGatekeeperPose,
  // The wheel stands still, the plates hang down.
  stopped: { ...REST, sink: 0.12, liftLeft: -0.3, liftRight: -0.3, form: 1 },
  drawBody,
});

/** @param {number} [length] How far a push reaches from its middle. */
function drawBody(context, x, y, pose, length = 0) {
  const paint = (colour) => (pose.flash ? COLORS.flash : colour);
  const [fx, fy] = pose.front;
  const feet = y + FEET_BELOW;
  context.save();
  context.fillStyle = COLORS.shadow;
  context.beginPath();
  context.ellipse(x, feet, 30, 9, 0, 0, Math.PI * 2);
  context.fill();
  context.lineWidth = 2;
  context.lineJoin = "round";
  context.strokeStyle = COLORS.edge;
  const plates = () => drawPlates(context, x + pose.dx, feet, pose, paint, length);
  // What is stretched out to the north lies behind it.
  if (fy < -0.3) plates();
  context.save();
  context.translate(x + pose.dx, feet);
  context.scale(1, 1 - pose.sink);
  // The chassis on its rollers, the body with its stone shoulders, and the hollow the wheel sits in.
  for (const rx of [-15, 0, 15]) circle(context, rx, -4, 4, COLORS.metalDark);
  box(context, -22, -16, 44, 10, paint(COLORS.metalDark));
  box(context, -17, -46, 34, 31, paint(COLORS.metal));
  box(context, -21, -54, 42, 9, paint(COLORS.stone));
  context.fillStyle = COLORS.mark;
  for (const mx of [-7, -1, 5]) context.fillRect(mx, -52, 2, 5);
  drawWheel(context, pose, paint);
  context.restore();
  if (fy >= -0.3) plates();
  if (pose.guarding) drawClash(context, x, feet - 30);
  context.restore();
}

/** Closed the shell shows a slit; open it lies bare, in the second form for good with the shell turned outwards. */
function drawWheel(context, { form, open, turn }, paint) {
  const bare = form > 0 ? 1 : open;
  if (open > 0) {
    context.fillStyle = `rgba(${COLORS.glow}, ${0.4 * open})`;
    circlePath(context, 0, -31, 17);
    context.fill();
  }
  circle(context, 0, -31, 11, COLORS.hollow);
  if (bare > 0.2) {
    context.save();
    context.translate(0, -31);
    context.rotate(turn);
    context.strokeStyle = open > 0 ? COLORS.wheelOpen : COLORS.wheel;
    context.lineWidth = 2.5;
    circlePath(context, 0, 0, 7);
    for (let i = 0; i < 3; i += 1) {
      const angle = (i * Math.PI) / 3;
      context.moveTo(Math.cos(angle) * -9, Math.sin(angle) * -9);
      context.lineTo(Math.cos(angle) * 9, Math.sin(angle) * 9);
    }
    context.stroke();
    context.restore();
  }
  // The two halves of the shell: over the wheel, a little apart, or folded out like wings.
  const apart = form > 0 ? 17 : 6 * open;
  const tilt = form > 0 ? 0.5 : 0;
  for (const side of [-1, 1]) {
    context.save();
    context.translate(side * (apart + 6), -31);
    context.rotate(side * tilt);
    box(context, -5.5, -13, 11, 26, paint(COLORS.metal));
    context.restore();
  }
}

/** The arms: each a plate of a gate with its bars. */
function drawPlates(context, x, feet, { liftLeft, liftRight, back, close, reach, front: [fx, fy], sink }, paint, length) {
  if (close > 0.5) {
    // Both together, pushed out along the marked strip as far as it goes.
    const far = 22 + Math.max(0, length - 36) * reach;
    const [px, py] = [x + fx * far, feet - 20 + fy * far];
    if (far > 30) {
      for (const [width, colour] of [[11, COLORS.edge], [7, COLORS.metalDark]]) {
        context.strokeStyle = colour;
        context.lineWidth = width;
        context.beginPath();
        context.moveTo(x + fx * 12, feet - 20 + fy * 12);
        context.lineTo(px, py);
        context.stroke();
      }
      context.strokeStyle = COLORS.edge;
      context.lineWidth = 2;
    }
    // As wide as the strip across, seen from above; from the side one sees it standing.
    const wide = 8 + 28 * Math.abs(fy);
    plate(context, px - wide / 2, py - 17, wide, 34, paint);
    return;
  }
  for (const [side, lift] of [[-1, liftLeft], [1, liftRight]]) {
    // Drawn back both go behind it; after a sweep both lie out in front.
    const out = 27 + (back < 0 ? 4 : 0);
    let [px, py] = [x + side * out - fx * 12 * back, feet - 26 - fy * 8 * back + 8 * sink];
    if (lift > 0) py -= 30 * lift;
    if (lift < 0) [px, py] = [px + fx * 14 * -lift - side * 8 * -lift * Math.abs(fy), py + 12 * -lift + fy * 10 * -lift];
    plate(context, px - 6, py - 17, 12, 34, paint);
  }
}

function plate(context, x, y, w, h, paint) {
  box(context, x, y, w, h, paint(COLORS.plate));
  context.fillStyle = paint(COLORS.plateDark);
  for (let at = 7; at < h - 3; at += 9) context.fillRect(x + 1, y + at, w - 2, 2);
  context.fillStyle = COLORS.mark;
  context.fillRect(x + 1, y + h - 4, w - 2, 3);
}

/** A blow on the plates: short white strokes, nothing like the flash of a hit. */
function drawClash(context, x, y) {
  context.strokeStyle = COLORS.spark;
  context.lineWidth = 2.5;
  context.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const angle = i * (Math.PI / 4) + 0.3;
    context.moveTo(x + Math.cos(angle) * 20, y + Math.sin(angle) * 20);
    context.lineTo(x + Math.cos(angle) * 29, y + Math.sin(angle) * 29);
  }
  context.stroke();
}

function box(context, x, y, w, h, fill) {
  context.fillStyle = fill;
  context.fillRect(x, y, w, h);
  context.strokeRect(x, y, w, h);
}

function circlePath(context, x, y, r) {
  context.beginPath();
  context.arc(x, y, r, 0, Math.PI * 2);
}

function circle(context, x, y, r, fill) {
  circlePath(context, x, y, r);
  context.fillStyle = fill;
  context.fill();
  context.stroke();
}
