/**
 * @module render/perception-layer
 * Responsibility: draw the water the player perceives (0168): ripples running along each path. Where something
 *   is wrong they break off or turn round and round; the shape alone tells it, not the colour.
 * Owns state: none.
 * Public API: drawPerception(context, view)
 * Depends on: rules/perception
 *
 * It names no device and no answer. The movement follows the logic steps, so a paused game holds still.
 */
import { PATH_END } from "../rules/perception.js";

const COLORS = Object.freeze({ ripple: "#d8f6ff", edge: "#17343f" });
// Between two ripples; a broken trace is short, so its ripples stand closer.
const GAP = Object.freeze({ flows: 26, swirls: 26, broken: 13, still: 42 });
const SPEED = 0.9;
const RIPPLE = 9;
const FADE_STEPS = 24;
// The last stretch of a broken path, along which its ripples fade and fall apart.
const BREAK_LENGTH = 24;
const EDDIES = Object.freeze([[22, 0], [34, 2.1], [46, 4.2]]);

/**
 * @param {CanvasRenderingContext2D} context
 * @param {{ paths: object[], step: number, steps: number }|null} view getPerceivedPaths result.
 */
export function drawPerception(context, view) {
  if (!view) return;
  const fade = Math.min(1, view.step / FADE_STEPS, (view.steps - view.step) / FADE_STEPS);
  if (fade <= 0) return;
  context.save();
  context.lineCap = "round";
  for (const { points, end, strength: force } of view.paths) {
    // Weak water leaves faint ripples; water that rises and falls, now strong and now faint ones.
    const might = force === "weak" ? 0.4 : force === "uneven" ? 0.55 + 0.45 * Math.sin(view.step * 0.12) : 1;
    const length = measure(points);
    const still = end === PATH_END.STILL;
    for (let at = still ? GAP[end] / 2 : (view.step * SPEED) % GAP[end]; at < length; at += GAP[end]) {
      const left = length - at;
      const strength = still ? 0.3 : end === PATH_END.BROKEN ? 0.5 + 0.4 * Math.min(1, left / BREAK_LENGTH) : 1;
      drawRipple(context, placeAt(points, at), fade * strength * might, end === PATH_END.BROKEN && left < BREAK_LENGTH);
    }
    if (end === PATH_END.SWIRLS) drawEddies(context, points.at(-1), view.step, fade);
  }
  context.restore();
}

/** An arc across the flow, bulging the way it runs; one that is falling apart has lost its middle. */
function drawRipple(context, { x, y, angle }, alpha, apart) {
  const arcs = apart ? [[-0.95, -0.4], [0.4, 0.95]] : [[-0.95, 0.95]];
  for (const [from, to] of arcs) strokeArc(context, x, y, RIPPLE, angle + from, angle + to, alpha);
}

function drawEddies(context, [x, y], step, alpha) {
  for (const [radius, phase] of EDDIES) strokeArc(context, x, y, radius, step * 0.05 + phase, step * 0.05 + phase + 2.4, alpha * 0.9);
}

function strokeArc(context, x, y, radius, from, to, alpha) {
  for (const [color, width] of [[COLORS.edge, 5], [COLORS.ripple, 2.5]]) {
    context.globalAlpha = alpha * (color === COLORS.edge ? 0.6 : 1);
    context.strokeStyle = color;
    context.lineWidth = width;
    context.beginPath();
    context.arc(x, y, radius, from, to);
    context.stroke();
  }
}

function measure(points) {
  let length = 0;
  for (let i = 1; i < points.length; i += 1) length += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  return length;
}

function placeAt(points, distance) {
  let left = distance;
  for (let i = 1; i < points.length; i += 1) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const length = Math.hypot(bx - ax, by - ay);
    if (left <= length) return { x: ax + ((bx - ax) * left) / length, y: ay + ((by - ay) * left) / length, angle: Math.atan2(by - ay, bx - ax) };
    left -= length;
  }
  const [x, y] = points.at(-1);
  return { x, y, angle: 0 };
}
