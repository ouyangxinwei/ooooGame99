/**
 * @module render/foe-figures
 * Responsibility: draw the kinds of enemies from chapter 2 on by the program (0183) until there are pictures: a small
 *   stone thrower, a horned beast and a stone warden with a shield.
 * Owns state: none.
 * Public API: FOE_HEIGHT, isFoeFigure(figure), drawFoe(context, enemy, now), drawFoeFall(context, enemy, progress, now?, playerX?)
 * Depends on: rules/geometry
 *
 * Everything shown follows the encounter view; it never decides a hit.
 */
import { FACING_VECTOR } from "../rules/geometry.js";
export const FOE_HEIGHT = 36;

const COLORS = Object.freeze({
  shadow: "rgba(18, 20, 16, 0.38)",
  edge: "#2a2620",
  stone: "#9a937f",
  stoneDark: "#6b6556",
  mark: "#d07a2c",
  wood: "#7b5a36",
  hide: "#7d5a44",
  hideDark: "#573c2e",
  horn: "#e6dcc0",
  shield: "#6f8790",
  shieldEdge: "#24343b",
  flash: "#ffffff",
  guard: "#dff4ff",
  dust: "#cbbf9f",
});
const FEET_BELOW = 10;
// How far the charger gets before it is out of sight.
const RUN_AWAY = 170;
// From here on in the windup the stone is in the air; it lands in the step the throw is judged.
const LET_GO = 0.7;

const FIGURES = Object.freeze({ thrower: drawThrower, charger: drawCharger, warden: drawWarden });

/**
 * @param {string} [figure] An enemy type's figure.
 * @returns {boolean} Whether this module draws it.
 */
export function isFoeFigure(figure) {
  return Object.hasOwn(FIGURES, String(figure));
}

/** @param {object} enemy One of the encounter view's enemies. */
export function drawFoe(context, enemy, now) {
  drawBody(context, enemy, now, 1);
  if (enemy.figure === "thrower") drawStone(context, enemy);
}

/** It sinks together where it fell. */
export function drawFoeFall(context, enemy, progress, now = 0, playerX = enemy.x - 1) {
  if (enemy.figure === "charger") {
    // It is an animal and only runs away from the player.
    const away = playerX > enemy.x ? -1 : 1;
    context.globalAlpha = Math.min(1, (1 - progress) * 2);
    drawBody(context, { ...enemy, x: enemy.x + away * RUN_AWAY * progress, facing: away > 0 ? "east" : "west", phase: "strike", flashing: false, guarding: false }, now, 1);
    context.globalAlpha = 1;
    return;
  }
  context.globalAlpha = 1 - progress;
  drawBody(context, { ...enemy, phase: "recovery", flashing: progress < 0.2, guarding: false }, 0, 1 - 0.7 * progress);
  context.globalAlpha = 1;
}

function drawBody(context, enemy, now, height) {
  const shake = enemy.flashing ? Math.sin(now / 14) * 2 : 0;
  context.save();
  context.fillStyle = COLORS.shadow;
  context.beginPath();
  context.ellipse(enemy.x, enemy.y + FEET_BELOW, 17, 5, 0, 0, Math.PI * 2);
  context.fill();
  context.translate(enemy.x + shake, enemy.y + FEET_BELOW);
  context.scale(1, height);
  context.lineWidth = 2;
  context.lineJoin = "round";
  context.strokeStyle = COLORS.edge;
  const paint = (colour) => (enemy.flashing ? COLORS.flash : colour);
  FIGURES[enemy.figure](context, enemy, { now, paint, p: enemy.phaseProgress, facing: FACING_VECTOR[enemy.facing] ?? FACING_VECTOR.west });
  context.restore();
}

function box(context, x, y, w, h, fill) {
  context.fillStyle = fill;
  context.fillRect(x, y, w, h);
  context.strokeRect(x, y, w, h);
}

function shape(context, points, fill) {
  context.fillStyle = fill;
  context.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? context.moveTo(x, y) : context.lineTo(x, y)));
  context.closePath();
  context.fill();
  context.stroke();
}

/** A stone base on feet; its arm goes back while it aims, snaps over, and is loaded again afterwards. */
function drawThrower(context, { phase }, { now, paint, p, facing: [fx] }) {
  const side = fx === 0 ? -1 : fx;
  const walk = phase === "approach" ? Math.sin(now / 120) * 2 : 0;
  box(context, -12, -6 + Math.min(0, walk), 7, 6, paint(COLORS.stoneDark));
  box(context, 5, -6 + Math.min(0, -walk), 7, 6, paint(COLORS.stoneDark));
  box(context, -14, -19, 28, 13, paint(COLORS.stone));
  context.fillStyle = COLORS.mark;
  context.fillRect(-9, -14, 18, 3);
  // The arm's angle from upright, towards the back: far down when drawn, over the front after the throw.
  let back = 0.5;
  if (phase === "windup") back = p < LET_GO ? 0.5 + 0.9 * (p / LET_GO) : 1.4 - 2.2 * Math.min(1, ((p - LET_GO) / (1 - LET_GO)) * 3);
  else if (phase === "strike") back = -0.8;
  else if (phase === "recovery") back = -0.8 + 1.3 * p;
  else if (phase === "swept") back = 1.5;
  context.save();
  context.translate(0, -18);
  context.rotate(-side * back);
  box(context, -2, -20, 4, 20, paint(COLORS.wood));
  shape(context, [[-6, -20], [6, -20], [4, -15], [-4, -15]], paint(COLORS.wood));
  // Loaded, except while the stone is away.
  const away = (phase === "windup" && p >= LET_GO) || phase === "strike" || (phase === "recovery" && p < 0.8) || phase === "swept";
  if (!away) drawRock(context, 0, -24, 5);
  context.restore();
}

function drawRock(context, x, y, r) {
  shape(context, [[x - r, y], [x - r * 0.4, y - r], [x + r * 0.7, y - r * 0.8], [x + r, y + r * 0.2], [x + r * 0.2, y + r], [x - r * 0.7, y + r * 0.7]], COLORS.stoneDark);
}

/** The thrown stone on its way to the marked place, and its splinters when it lands. */
function drawStone(context, { x, y, phase, phaseProgress, telegraph }) {
  if (!telegraph) return;
  context.save();
  context.strokeStyle = COLORS.edge;
  context.lineWidth = 1.5;
  if (phase === "windup" && phaseProgress >= LET_GO) {
    const p = (phaseProgress - LET_GO) / (1 - LET_GO);
    drawRock(context, x + (telegraph.x - x) * p, y - 32 + (telegraph.y - y + 32) * p - Math.sin(Math.PI * p) * 46, 7);
  } else if (phase === "strike") {
    for (let i = 0; i < 6; i += 1) {
      const angle = i * 1.05;
      const way = 6 + 14 * phaseProgress;
      drawRock(context, telegraph.x + Math.cos(angle) * way, telegraph.y + Math.sin(angle) * way * 0.6 - 6 * Math.sin(Math.PI * phaseProgress), 3);
    }
  }
  context.restore();
}

/** Low and long; the head goes down and a forefoot scrapes before it runs. */
function drawCharger(context, { phase }, { now, paint, p, facing: [fx, fy] }) {
  const side = fx === 0 ? -1 : fx;
  const running = phase === "strike";
  const gait = phase === "approach" || running ? Math.sin(now / (running ? 35 : 110)) * 4 : 0;
  const scrape = phase === "windup" ? Math.max(0, Math.sin(now / 60)) * 5 : 0;
  const low = phase === "windup" ? 8 * Math.min(1, p * 2) : running ? 8 : phase === "recovery" || phase === "swept" ? 5 : 0;
  context.save();
  context.scale(side, 1);
  if (running || (phase === "recovery" && p < 0.25)) {
    context.fillStyle = COLORS.dust;
    for (let i = 0; i < 4; i += 1) {
      context.beginPath();
      context.arc(-18 - i * 7, -3 - (i % 2) * 4, 4 - i * 0.6, 0, Math.PI * 2);
      context.fill();
    }
  }
  for (const [x, lift] of [[-13, gait], [-7, -gait], [5, -gait], [10, gait + scrape]]) box(context, x, -10 - Math.max(0, lift), 4, 10 , paint(COLORS.hideDark));
  context.fillStyle = paint(COLORS.hide);
  context.beginPath();
  context.ellipse(-1, -16, 16, 9, -0.06, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  // The hump of the shoulders, then the head: towards the viewer or away when it runs down or up.
  context.fillStyle = paint(COLORS.hideDark);
  context.beginPath();
  context.ellipse(6, -21, 8, 6, 0, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  const [hx, hy] = fx === 0 ? [9, -17 + fy * 4 + low * 0.6] : [15, -20 + low];
  shape(context, [[hx - 6, hy - 5], [hx + 4, hy - 4], [hx + 8, hy + 3], [hx, hy + 6], [hx - 6, hy + 4]], paint(COLORS.hide));
  shape(context, [[hx - 2, hy - 4], [hx + 6, hy - 14 + low * 0.7], [hx + 13, hy - 12 + low * 1.1], [hx + 8, hy - 9 + low * 0.7], [hx + 3, hy - 2]], paint(COLORS.horn));
  context.fillStyle = COLORS.edge;
  context.fillRect(hx + 2, hy - 1, 2, 2);
  context.restore();
}

/** Broad stone behind a tall shield. The shield stands on the side it guards, and lies low while it cannot turn. */
function drawWarden(context, { phase, guarding }, { now, paint, p, facing: [fx, fy] }) {
  const walk = phase === "approach" ? Math.sin(now / 160) * 2 : 0;
  // Drawn back before the push, far out on it, low while it is open.
  let reach = 13;
  let drop = 0;
  if (phase === "windup") reach = 13 - 10 * Math.min(1, p * 1.6);
  else if (phase === "strike") reach = 24;
  else if (phase === "recovery") {
    reach = 20 - 6 * p;
    drop = 5 * (1 - p);
  } else if (phase === "swept") {
    reach = 16;
    drop = 9;
  }
  const shield = () => {
    context.save();
    context.translate(fx * reach, fy * reach * 0.55 + drop);
    const half = fx === 0 ? 12 : 5;
    shape(context, [[-half, -27], [half, -27], [half, -8], [0, -1], [-half, -8]], guarding ? COLORS.guard : paint(COLORS.shield));
    context.strokeStyle = guarding ? COLORS.flash : COLORS.shieldEdge;
    context.beginPath();
    context.moveTo(0, -24);
    context.lineTo(0, -6);
    context.moveTo(-half + 1, -17);
    context.lineTo(half - 1, -17);
    context.stroke();
    if (guarding) drawClash(context, fx, fy, half);
    context.restore();
  };
  if (fy < 0) shield();
  box(context, -9, -8 + Math.min(0, walk), 7, 8, paint(COLORS.stoneDark));
  box(context, 2, -8 + Math.min(0, -walk), 7, 8, paint(COLORS.stoneDark));
  box(context, -12, -25, 24, 18, paint(COLORS.stone));
  box(context, -6, -34, 12, 9, paint(COLORS.stone));
  context.fillStyle = COLORS.mark;
  // Its face looks where the shield stands; from behind there is none.
  if (fy >= 0) context.fillRect(-4 + fx * 3, -31, 8, 2);
  if (fy >= 0) shield();
}

/** Short strokes off the side that was struck. */
function drawClash(context, fx, fy, half) {
  context.strokeStyle = COLORS.flash;
  context.lineWidth = 2;
  context.beginPath();
  for (const turn of [-0.7, 0, 0.7]) {
    const angle = Math.atan2(fy, fx) + turn;
    const from = half + 4;
    context.moveTo(Math.cos(angle) * from, -16 + Math.sin(angle) * from);
    context.lineTo(Math.cos(angle) * (from + 9), -16 + Math.sin(angle) * (from + 9));
  }
  context.stroke();
}
