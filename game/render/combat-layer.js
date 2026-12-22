/**
 * @module render/combat-layer
 * Responsibility: draw the forest encounter (0036): the enemy, its telegraphed attack area, the player's
 *   attack area, hit flashes, health bars and the failure text. Greybox shapes; on an area with a picture
 *   (0127) the bodies and the swing come from render/combat-sprites and only the rest is drawn here.
 * Owns state: none (draws the view rules/queries.getEncounterView gives for one snapshot).
 * Public API: drawEncounterGround(context, view), drawTelegraphOver(context, view), drawEncounterBodies(context, view, player, options)
 * Depends on: none
 *
 * Everything drawn here comes from the encounter view, which comes from the state: the picture never
 * decides a hit. Ground marks (telegraph, attack area) are drawn under the bodies; bodies, bars and text
 * over the player.
 */

const COLORS = Object.freeze({
  enemy: "#7a2f3a",
  enemyEdge: "#2a0f14",
  flash: "#ffffff",
  telegraph: "200, 40, 40",
  attack: "#f2efe6",
  hpBack: "#1b1c17",
  hpPlayer: "#7fc97a",
  hpEnemy: "#d9534f",
  failedBack: "rgba(20, 10, 10, 0.55)",
  failedText: "#f4efe0",
});

const FACING_VECTOR = Object.freeze({ east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] });

/**
 * The marks on the ground: the enemy's telegraphed area (a red circle growing more opaque through the
 * windup, solid on the strike) and the player's attack area while attacking.
 * @param {CanvasRenderingContext2D} context
 * @param {object|null} view getEncounterView result.
 * @param {boolean} [sprites] Whether the player's swing is drawn as a sprite effect instead.
 */
export function drawEncounterGround(context, view, sprites = false) {
  const enemy = view?.enemy;
  if (enemy?.telegraph) {
    const alpha = enemy.phase === "strike" ? 0.75 : 0.15 + 0.45 * enemy.windupProgress;
    context.fillStyle = `rgba(${COLORS.telegraph}, ${alpha})`;
    context.strokeStyle = `rgba(${COLORS.telegraph}, 0.9)`;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(enemy.telegraph.x, enemy.telegraph.y, enemy.telegraph.radius, 0, Math.PI * 2);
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

/** The danger area once more, faint, over the bodies: a picture standing in it must not hide it. */
export function drawTelegraphOver(context, view) {
  const telegraph = view?.enemy?.telegraph;
  if (!telegraph) return;
  context.fillStyle = `rgba(${COLORS.telegraph}, ${0.1 + 0.22 * view.enemy.windupProgress})`;
  context.strokeStyle = `rgba(${COLORS.telegraph}, 0.95)`;
  context.lineWidth = 2;
  context.beginPath();
  context.arc(telegraph.x, telegraph.y, telegraph.radius, 0, Math.PI * 2);
  context.fill();
  context.stroke();
}

/**
 * The enemy (until it is defeated), the player's hit flash, both health bars while the encounter runs,
 * and the failure text.
 * @param {CanvasRenderingContext2D} context
 * @param {object|null} view getEncounterView result.
 * @param {{ x: number, y: number }} player Player position.
 * @param {{ playerHalfSize: number, labelUnits: number, area: { width: number, height: number },
 *   text: { failed: string, failedHint: string }, spriteHeight?: number }} options spriteHeight: set when
 *   sprites show the bodies; the bars then go above them, the enemy's higher so that both can be read.
 *   figureHeight: set when the enemy alone is drawn by a figure of its own.
 */
export function drawEncounterBodies(context, view, player, options) {
  if (!view) return;
  const enemy = view.enemy;
  const { spriteHeight, figureHeight } = options;
  const drawnHeight = spriteHeight ?? figureHeight;
  if (enemy && !drawnHeight) drawEnemy(context, enemy);
  if (enemy && view.status !== "idle") drawBar(context, enemy.x, enemy.y - (drawnHeight ? drawnHeight + 9 : enemy.halfSize + 10), enemy.hp, enemy.maxHp, COLORS.hpEnemy);
  if (view.player) {
    const half = options.playerHalfSize;
    if (view.player.flashing && !spriteHeight) {
      context.strokeStyle = COLORS.flash;
      context.lineWidth = 3;
      context.strokeRect(player.x - half - 3, player.y - half - 3, half * 2 + 6, half * 2 + 6);
    }
    drawBar(context, player.x, player.y - (spriteHeight ?? half + 8), view.player.hp, view.player.maxHp, COLORS.hpPlayer);
  }
  if (view.status === "failed") drawFailed(context, options);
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

function drawBar(context, x, y, hp, maxHp, color) {
  const width = 24;
  context.fillStyle = COLORS.hpBack;
  context.fillRect(x - width / 2 - 1, y - 3, width + 2, 6);
  context.fillStyle = color;
  context.fillRect(x - width / 2, y - 2, (width * Math.max(0, hp)) / maxHp, 4);
}

function drawFailed(context, { area, labelUnits, text }) {
  context.fillStyle = COLORS.failedBack;
  context.fillRect(0, 0, area.width, area.height);
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = COLORS.failedText;
  context.font = `bold ${labelUnits * 2.4}px system-ui, sans-serif`;
  context.fillText(text.failed, area.width / 2, area.height / 2 - labelUnits);
  context.font = `${labelUnits * 1.2}px system-ui, sans-serif`;
  context.fillText(text.failedHint, area.width / 2, area.height / 2 + labelUnits * 1.6);
}
