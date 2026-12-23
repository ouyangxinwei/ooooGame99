/**
 * @module render/combat-layer
 * Responsibility: draw the forest encounter (0036): the enemy, its telegraphed attack area, the player's
 *   attack area, hit flashes and health bars. Greybox shapes; bodies with a picture (0127) and the swing
 *   come from render/combat-sprites and only the rest is drawn here. Any number of enemies (0143).
 * Owns state: none (draws the view rules/queries.getEncounterView gives for one snapshot).
 * Public API: drawFightDevices(context, devices, now), drawEncounterGround(context, view), drawTelegraphOver(context, view), drawEncounterBodies(context, view, player, options),
 *   drawForms(context, view, x, y)
 * Depends on: rules/geometry
 *
 * Everything drawn here comes from the encounter view, which comes from the state: the picture never
 * decides a hit. Ground marks (telegraph, attack area) are drawn under the bodies; bodies and bars
 * over the player.
 */
import { FACING_VECTOR } from "../rules/geometry.js";

const COLORS = Object.freeze({
  enemy: "#7a2f3a",
  enemyEdge: "#2a0f14",
  flash: "#ffffff",
  telegraph: "200, 40, 40",
  attack: "#f2efe6",
  hpBack: "#1b1c17",
  hpPlayer: "#7fc97a",
  hpEnemy: "#d9534f",
  stamina: "#e3a23c",
  water: "79, 159, 196",
  foam: "214, 240, 246",
});


/**
 * The water a valve lets loose (0182): the channel marked before it comes, the water itself, and how much stands ready.
 * @param {object[]} devices getFightDevices result.
 * @param {number} now Milliseconds.
 */
export function drawFightDevices(context, devices, now) {
  for (const { channel, basin, flow, phase, progress, marker, level } of devices) {
    // The water upstream: it sinks as it runs out and rises again.
    if (level > 0) {
      const inset = 4 + (1 - level) * (Math.min(basin.w, basin.h) / 2 - 5);
      context.fillStyle = `rgba(${COLORS.water}, ${0.45 + 0.45 * level})`;
      context.fillRect(basin.x + inset, basin.y + inset, basin.w - inset * 2, basin.h - inset * 2);
      context.strokeStyle = `rgba(${COLORS.foam}, 0.5)`;
      context.lineWidth = 1;
      context.strokeRect(basin.x + inset, basin.y + inset, basin.w - inset * 2, basin.h - inset * 2);
    }
    const down = flow === "north" || flow === "south";
    const back = flow === "north" || flow === "west";
    const { x, y, w, h } = channel;
    if (phase === "warning") {
      // Stripes across the whole channel: never told by the colour alone, and unlike an enemy's circle.
      context.save();
      context.beginPath();
      context.rect(x, y, w, h);
      context.clip();
      context.fillStyle = `rgba(${COLORS.water}, ${0.12 + 0.3 * progress})`;
      context.fillRect(x, y, w, h);
      context.strokeStyle = `rgba(${COLORS.foam}, 0.85)`;
      context.lineWidth = 3;
      context.beginPath();
      const [along, across] = down ? [h, w] : [w, h];
      const shift = (now / 30) % 24;
      for (let i = -1; i * 24 < along + 24; i += 1) {
        // Arrowheads pointing where the water will push.
        const tip = back ? along - (i * 24 + shift) : i * 24 + shift;
        const tail = tip + (back ? 9 : -9);
        const points = [[0, tail], [across / 2, tip], [across, tail]].map(([side, at]) => (down ? [x + side, y + at] : [x + at, y + side]));
        points.forEach(([px, py], n) => (n === 0 ? context.moveTo(px, py) : context.lineTo(px, py)));
      }
      context.stroke();
      context.restore();
    }
    if (phase === "warning" || phase === "flowing") {
      context.strokeStyle = `rgba(${COLORS.foam}, 0.95)`;
      context.lineWidth = 2;
      context.strokeRect(x, y, w, h);
    }
    if (phase === "flowing") {
      // The front runs down within a few steps; then the whole channel carries, to the last step.
      const front = Math.min(1, 0.2 + progress * 8);
      const [from, to] = back ? [1 - front, 1] : [0, front];
      context.fillStyle = `rgba(${COLORS.water}, 0.85)`;
      if (down) context.fillRect(x, y + h * from, w, h * (to - from));
      else context.fillRect(x + w * from, y, w * (to - from), h);
      context.strokeStyle = `rgba(${COLORS.foam}, 0.9)`;
      context.lineWidth = 2;
      context.beginPath();
      const length = down ? h : w;
      for (let i = 0; i < length / 14; i += 1) {
        const at = ((i * 14 + (back ? -1 : 1) * (now / 4)) % length + length) % length;
        if (at < length * from || at > length * to - 8) continue;
        const side = 5 + ((i * 17) % ((down ? w : h) - 10));
        if (down) { context.moveTo(x + side, y + at); context.lineTo(x + side, y + at + 8); }
        else { context.moveTo(x + at, y + side); context.lineTo(x + at + 8, y + side); }
      }
      context.stroke();
    }
    // What is left of it runs off: it carries nobody any more.
    if (phase === "refilling" && progress < 0.05) {
      context.fillStyle = `rgba(${COLORS.water}, ${0.6 * (1 - progress * 20)})`;
      context.fillRect(x, y, w, h);
    }
    // How much water stands ready: a gauge of four beside the valve.
    const [gx, gy] = [marker.x - 21, marker.y - 10];
    context.fillStyle = COLORS.hpBack;
    context.fillRect(gx - 1, gy - 1, 7, 21);
    context.fillStyle = `rgb(${COLORS.water})`;
    for (let i = 0; i < Math.floor(level * 4 + 0.001); i += 1) context.fillRect(gx, gy + 15 - i * 5, 5, 4);
  }
}

/** Water dripping from an enemy that was carried off: it stands still and is open. */
function drawSwept(context, { x, y, halfSize }, now) {
  context.strokeStyle = `rgba(${COLORS.foam}, 0.95)`;
  context.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const angle = now / 300 + (i * Math.PI * 2) / 3;
    context.beginPath();
    context.ellipse(x + Math.cos(angle) * 11, y - halfSize - 24 + Math.sin(angle) * 4, 3, 2, 0, 0, Math.PI * 2);
    context.stroke();
  }
}

/**
 * The marks on the ground: each enemy's telegraphed area (a red circle growing more opaque through the
 * windup, solid on the strike) and the player's attack area while attacking.
 * @param {CanvasRenderingContext2D} context
 * @param {object|null} view getEncounterView result.
 * @param {boolean} [sprites] Whether the player's swing is drawn as a sprite effect instead.
 */
export function drawEncounterGround(context, view, sprites = false) {
  for (const enemy of view?.enemies ?? []) {
    if (!enemy.telegraph) continue;
    const alpha = enemy.phase === "strike" ? 0.75 : 0.15 + 0.45 * enemy.windupProgress;
    context.fillStyle = `rgba(${COLORS.telegraph}, ${alpha})`;
    context.strokeStyle = `rgba(${COLORS.telegraph}, 0.9)`;
    context.lineWidth = 2;
    traceTelegraph(context, enemy.telegraph);
    context.fill();
    context.stroke();
  }
  const rect = view?.player?.attackRect;
  if (rect && !sprites) {
    // Outline during the windup; filled on the steps right after the hit is judged.
    context.strokeStyle = COLORS.attack;
    context.fillStyle = COLORS.attack;
    context.lineWidth = 1.5;
    context.globalAlpha = view.player.striking ? 0.6 : 0.9;
    if (view.player.striking) context.fillRect(rect.x, rect.y, rect.w, rect.h);
    else context.strokeRect(rect.x, rect.y, rect.w, rect.h);
    context.globalAlpha = 1;
  }
}

/** Exactly what rules/geometry judges: a circle, its half towards front, a ring, or a lane. */
function traceTelegraph(context, { x, y, radius, innerRadius, front, length, width }) {
  context.beginPath();
  if (length) {
    const [ax, ay] = [(-front.dy * width) / 2, (front.dx * width) / 2];
    const [bx, by] = [x + front.dx * length, y + front.dy * length];
    context.moveTo(x + ax, y + ay);
    context.lineTo(bx + ax, by + ay);
    context.lineTo(bx - ax, by - ay);
    context.lineTo(x - ax, y - ay);
    return context.closePath();
  }
  if (!front) {
    context.arc(x, y, radius, 0, Math.PI * 2);
    if (innerRadius) {
      // Drawn the other way round, so that filling leaves the middle free.
      context.moveTo(x + innerRadius, y);
      context.arc(x, y, innerRadius, 0, Math.PI * 2, true);
    }
    return undefined;
  }
  const angle = Math.atan2(front.dy, front.dx);
  context.arc(x, y, radius, angle - Math.PI / 2, angle + Math.PI / 2);
  return context.closePath();
}

/** How many forms a boss still has, this one included: full stones; those behind it are empty and crossed out. */
export function drawForms(context, view, x, y) {
  for (const { form, forms } of view?.status === "active" ? view.enemies : []) {
    if (forms < 2) continue;
    context.save();
    context.globalAlpha = 0.75;
    context.lineWidth = 1.5;
    for (let i = 0; i < forms; i += 1) {
      const cx = x + (i - (forms - 1) / 2) * 22;
      const gone = i < form;
      context.fillStyle = gone ? COLORS.hpBack : COLORS.hpEnemy;
      context.strokeStyle = COLORS.attack;
      context.beginPath();
      for (const [dx, dy] of [[0, -8], [7, 0], [0, 8], [-7, 0]]) context.lineTo(cx + dx, y + dy);
      context.closePath();
      context.fill();
      context.stroke();
      if (!gone) continue;
      context.beginPath();
      context.moveTo(cx - 7, y + 6);
      context.lineTo(cx + 7, y - 6);
      context.stroke();
    }
    context.restore();
  }
}

/** The danger area once more, faint, over the bodies: a picture standing in it must not hide it. */
export function drawTelegraphOver(context, view) {
  for (const { telegraph, windupProgress } of view?.enemies ?? []) {
    if (!telegraph) continue;
    context.fillStyle = `rgba(${COLORS.telegraph}, ${0.1 + 0.22 * windupProgress})`;
    context.strokeStyle = `rgba(${COLORS.telegraph}, 0.95)`;
    context.lineWidth = 2;
    traceTelegraph(context, telegraph);
    context.fill();
    context.stroke();
  }
}

/**
 * The enemies still standing, the player's hit flash, and both health bars while the encounter runs.
 * @param {CanvasRenderingContext2D} context
 * @param {object|null} view getEncounterView result.
 * @param {{ x: number, y: number }} player Player position.
 * @param {{ playerHalfSize: number, playerHeight?: number, heightOf?: (enemy: object) => number|undefined }} options
 *   Heights are set when a picture or figure shows that body; its bar then goes above it, an enemy's higher so
 *   that both can be read.
 */
export function drawEncounterBodies(context, view, player, options) {
  if (!view) return;
  const { playerHeight, heightOf = () => undefined } = options;
  for (const enemy of view.enemies) if (!heightOf(enemy)) drawEnemy(context, enemy);
  for (const enemy of view.enemies) if (enemy.phase === "swept") drawSwept(context, enemy, options.now ?? 0);
  for (const enemy of view.status === "idle" ? [] : view.enemies) {
    const enemyHeight = heightOf(enemy);
    drawBar(context, enemy.x, enemy.y - (enemyHeight ? enemyHeight + 9 : enemy.halfSize + 10), enemy.hp, enemy.maxHp, COLORS.hpEnemy);
  }
  if (view.player) {
    const half = options.playerHalfSize;
    if (view.player.flashing && !playerHeight) {
      context.strokeStyle = COLORS.flash;
      context.lineWidth = 3;
      context.strokeRect(player.x - half - 3, player.y - half - 3, half * 2 + 6, half * 2 + 6);
    }
    drawBar(context, player.x, player.y - (playerHeight ?? half + 8), view.player.hp, view.player.maxHp, COLORS.hpPlayer);
    if (view.player.stamina) drawStamina(context, player.x, player.y - (playerHeight ?? half + 8) + 4, view.player.stamina);
    if (view.player.braced > 0 || view.player.blocking) drawBrace(context, player, view.player);
  }
}

function drawEnemy(context, enemy) {
  const half = enemy.halfSize;
  context.fillStyle = enemy.flashing ? COLORS.flash : COLORS.enemy;
  context.strokeStyle = COLORS.enemyEdge;
  context.lineWidth = 2;
  // A diamond, so it never reads as the square player.
  context.beginPath();
  context.moveTo(enemy.x, enemy.y - half - 2);
  context.lineTo(enemy.x + half + 2, enemy.y);
  context.lineTo(enemy.x, enemy.y + half + 2);
  context.lineTo(enemy.x - half - 2, enemy.y);
  context.closePath();
  context.fill();
  context.stroke();
  const [fx, fy] = FACING_VECTOR[enemy.facing] ?? [-1, 0];
  context.beginPath();
  context.moveTo(enemy.x, enemy.y);
  context.lineTo(enemy.x + fx * (half + 6), enemy.y + fy * (half + 6));
  context.stroke();
}

/** Under the health bar: thinner and in five pieces, so it is not told apart by its colour alone. */
function drawStamina(context, x, y, { value, max }) {
  const [pieces, width] = [5, 24];
  const each = width / pieces;
  context.fillStyle = COLORS.hpBack;
  context.fillRect(x - width / 2 - 1, y - 1, width + 2, 4);
  context.fillStyle = COLORS.stamina;
  for (let i = 0; i < pieces; i += 1) {
    const share = Math.min(1, Math.max(0, (value / max) * pieces - i));
    if (share > 0) context.fillRect(x - width / 2 + i * each, y, (each - 1) * share, 2);
  }
}

/** Four corners around the body, thinner towards the end; white when they stopped damage. */
function drawBrace(context, { x, y }, { braced, blocking }) {
  const [half, arm] = [15, 6];
  context.strokeStyle = blocking ? COLORS.flash : COLORS.stamina;
  context.lineWidth = blocking ? 3 : 1 + 1.5 * braced;
  context.beginPath();
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    context.moveTo(x + sx * (half - arm), y - 8 + sy * half);
    context.lineTo(x + sx * half, y - 8 + sy * half);
    context.lineTo(x + sx * half, y - 8 + sy * (half - arm));
  }
  context.stroke();
}

function drawBar(context, x, y, hp, maxHp, color) {
  const width = 24;
  context.fillStyle = COLORS.hpBack;
  context.fillRect(x - width / 2 - 1, y - 3, width + 2, 6);
  context.fillStyle = color;
  context.fillRect(x - width / 2, y - 2, (width * Math.max(0, hp)) / maxHp, 4);
}
