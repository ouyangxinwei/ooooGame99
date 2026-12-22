/**
 * @module render/combat-sprites
 * Responsibility: the encounter on an area with a picture (0127): poses of the enemy sprite and of the
 *   player's attack, the swing, hit marks and the enemy's fall. The poses only follow the encounter view;
 *   they never decide a hit, and positions used by rules are not changed.
 * Owns state: the enemy last seen and when it fell, for the fall after it has left the state (presentation
 *   only, never saved).
 * Public API: getEnemyPose(enemy, now), getPlayerPose(fighter, facing, now), drawSwing(context, fighter,
 *   player), createEnemySprite() -> { draw(context, image, view, now), drawFall(context, image, view, now) }
 * Depends on: none
 */
const FACING_VECTOR = Object.freeze({ east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] });
const FACING_ANGLE = Object.freeze({ east: 0, south: Math.PI / 2, west: Math.PI, north: -Math.PI / 2 });
// The enemy picture has two cells: the enemy and its white flash; its feet are on the lower edge.
const CELL = 160;
const ENEMY_HEIGHT = 50;
const FEET_BELOW_CENTRE = 3;
const FALL_MS = 650;
const COLORS = Object.freeze({
  shadow: "rgba(18, 24, 12, 0.38)",
  swing: "255, 246, 214",
  spark: "#fff3c4",
  leaves: ["#6fae35", "#c9c92f", "#7a4a26"],
});
const REST = Object.freeze({ dx: 0, dy: 0, scaleX: 1, scaleY: 1, turn: 0, flash: false });

/**
 * @param {{ phase: string, phaseProgress: number, facing: string, flashing: boolean, x: number, y: number,
 *   telegraph: { x: number, y: number }|null }} enemy From the encounter view.
 * @param {number} now Milliseconds.
 * @returns {{ dx, dy, scaleX, scaleY, turn, flash }} Offset in units, scale about the feet, turn in radians.
 */
export function getEnemyPose(enemy, now) {
  const p = enemy.phaseProgress;
  // It lunges towards the marked area, which is fixed when the windup starts.
  let [tx, ty] = FACING_VECTOR[enemy.facing] ?? [-1, 0];
  if (enemy.telegraph) {
    const length = Math.hypot(enemy.telegraph.x - enemy.x, enemy.telegraph.y - enemy.y) || 1;
    [tx, ty] = [(enemy.telegraph.x - enemy.x) / length, (enemy.telegraph.y - enemy.y) / length];
  }
  const pose = { ...REST, flash: enemy.flashing };
  if (enemy.phase === "idle") {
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
  if (enemy.flashing) pose.dx += Math.sin(now / 14) * 2;
  return pose;
}

/**
 * @param {object|null|undefined} fighter The player's part of the encounter view.
 * @param {string} facing
 * @param {number} now Milliseconds.
 * @returns {{ dx: number, dy: number, alpha: number }}
 */
export function getPlayerPose(fighter, facing, now) {
  if (!fighter) return { dx: 0, dy: 0, alpha: 1 };
  const [fx, fy] = FACING_VECTOR[facing] ?? [1, 0];
  const p = fighter.attackProgress;
  const reach = fighter.attackPhase === "windup" ? -3 * p : fighter.attackPhase === "recovery" ? 8 * Math.max(0, 1 - p * 1.4) : 0;
  const shake = fighter.flashing ? Math.sin(now / 14) * 2 : 0;
  // Blinks for as long as another blow would do nothing.
  const alpha = fighter.invulnerable && Math.floor(now / 70) % 2 === 0 ? 0.45 : 1;
  return { dx: fx * reach + shake, dy: fy * reach, alpha };
}

/** The player's swing: a crescent over the attack area on the steps after the hit is judged. */
export function drawSwing(context, fighter, player) {
  if (fighter?.attackPhase !== "recovery" || fighter.attackProgress > 0.75) return;
  const p = fighter.attackProgress / 0.75;
  const middle = FACING_ANGLE[player.facing] ?? 0;
  const from = middle - 1.05;
  const to = from + 2.1 * Math.min(1, 0.45 + p * 1.4);
  const [x, y] = [player.x, player.y - 8];
  context.fillStyle = `rgba(${COLORS.swing}, ${0.9 * (1 - p)})`;
  context.beginPath();
  context.arc(x, y, 32, from, to);
  context.arc(x + Math.cos(middle) * 5, y + Math.sin(middle) * 5, 20, to, from, true);
  context.closePath();
  context.fill();
}

export function createEnemySprite() {
  let last = null;
  let fall = null;

  function drawCell(context, image, enemy, pose, alpha = 1) {
    const size = ENEMY_HEIGHT;
    const feet = enemy.y + FEET_BELOW_CENTRE;
    context.save();
    context.fillStyle = COLORS.shadow;
    context.globalAlpha = alpha;
    context.beginPath();
    context.ellipse(enemy.x + pose.dx * 0.6, feet - 1, 18, 5.5, 0, 0, Math.PI * 2);
    context.fill();
    context.translate(enemy.x + pose.dx, feet + pose.dy);
    context.rotate(pose.turn);
    // The picture looks at the viewer; it is mirrored so that a turn to the other side can be seen.
    context.scale(enemy.facing === "east" ? -pose.scaleX : pose.scaleX, pose.scaleY);
    context.drawImage(image, pose.flash ? CELL : 0, 0, CELL, CELL, -size / 2, -size, size, size);
    context.restore();
  }

  /** @param {object|null} view getEncounterView result. */
  function draw(context, image, view, now) {
    if (!view?.enemy) return;
    last = view.status === "active" ? view.enemy : null;
    fall = null;
    drawCell(context, image, view.enemy, getEnemyPose(view.enemy, now));
    if (view.enemy.flashing) drawSpark(context, view.enemy);
  }

  /** The enemy sinks and bursts into leaves once the encounter, seen running before, is completed. */
  function drawFall(context, image, view, now) {
    if (view?.status !== "completed") {
      if (!view?.enemy) last = null;
      return;
    }
    if (last) {
      fall = { enemy: last, start: now };
      last = null;
    }
    if (!fall) return;
    const p = (now - fall.start) / FALL_MS;
    if (p >= 1) {
      fall = null;
      return;
    }
    drawCell(context, image, fall.enemy, { ...REST, scaleX: 1 + 0.25 * p, scaleY: 1 - 0.75 * p, flash: p < 0.2 }, 1 - p);
    context.save();
    context.globalAlpha = 1 - p;
    for (let i = 0; i < 14; i += 1) {
      const angle = i * 2.4;
      const distance = (10 + (i % 5) * 6) * Math.sqrt(p) * 1.4;
      context.fillStyle = COLORS.leaves[i % COLORS.leaves.length];
      context.beginPath();
      context.ellipse(fall.enemy.x + Math.cos(angle) * distance, fall.enemy.y - 14 + Math.sin(angle) * distance * 0.7 + 22 * p * p, 3.2, 1.7, angle + p * 5, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  return Object.freeze({ draw, drawFall });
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
