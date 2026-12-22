/**
 * @module rules/combat
 * Responsibility: the minimum combat loop of 0036: starting an encounter when the player enters its
 *   trigger, the player's normal attack, the basic melee enemy (approach, windup, strike, recovery), hits
 *   with invulnerability, defeat (completes the encounter's event) and failure (pure state transitions).
 * Owns state: none (pure functions; the running encounter lives in GameState.world.encounter).
 * Public API: ENEMY_PHASE, ENCOUNTER_STATUS, PLAYER_ATTACK_PHASE, getActiveEncounter, isPlayerAttacking,
 *   isMovementLocked, startEncounterIfEntered, updateEncounter, playerAttackRect,
 *   isEnemyInAttackRange, isBodyInTelegraph
 * Depends on: rules/checkpoints, rules/constants, rules/movement, rules/player-stats, rules/story
 *
 * State of a running encounter (0036 decision 8): world.encounter = { id, status, player, enemy }, written
 * only here, cleared ({} world) in the very step the enemy is defeated, kept with status "failed" after a
 * failure until app/ replaces the whole state from a save. It is never saved: a checkpoint is not saveable
 * while world.encounter exists, and save validation rejects a non-empty world as a second guard.
 * - player: { hp, attackPhase: "none"|"windup"|"recovery", attackSteps, invulnSteps, flashSteps }
 * - enemy: { typeId, x, y, facing, hp, phase: "approach"|"windup"|"strike"|"recovery", phaseSteps,
 *   cooldownSteps, invulnSteps, flashSteps, telegraph: null | { x, y, radius } }
 * Health exists only during an encounter: every encounter starts at full health and none is carried out
 * (0036 decision 8). No random numbers: the same inputs always give the same fight.
 */
import { isInsideRect } from "./checkpoints.js";
import { EVENT_STATUS, RULE_EVENT, STEP_SECONDS } from "./constants.js";
import { facingFor, moveBody } from "./movement.js";
import { getPlayerStats } from "./player-stats.js";
import { completeEvent, hasEventInProgress } from "./story.js";

/** Enemy behaviour phases. "idle" is shown before the encounter starts and is never stored. */
export const ENEMY_PHASE = Object.freeze({
  IDLE: "idle",
  APPROACH: "approach",
  WINDUP: "windup",
  STRIKE: "strike",
  RECOVERY: "recovery",
});

export const ENCOUNTER_STATUS = Object.freeze({ ACTIVE: "active", FAILED: "failed" });

export const PLAYER_ATTACK_PHASE = Object.freeze({ NONE: "none", WINDUP: "windup", RECOVERY: "recovery" });

const FACING_VECTOR = Object.freeze({ east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] });

/** @returns {object|null} The running (or failed, not yet restarted) encounter of the world partition. */
export function getActiveEncounter(world) {
  return world.encounter ?? null;
}

/** @returns {boolean} Whether the player's attack (windup or recovery) is in progress. */
export function isPlayerAttacking(world) {
  return (world.encounter?.player.attackPhase ?? PLAYER_ATTACK_PHASE.NONE) !== PLAYER_ATTACK_PHASE.NONE;
}

/** @returns {boolean} The player cannot move: attacking, or the encounter has failed. */
export function isMovementLocked(world) {
  return isPlayerAttacking(world) || world.encounter?.status === ENCOUNTER_STATUS.FAILED;
}

/**
 * The player's attack area: a rectangle in front of the player's centre along its facing.
 * @param {{ x: number, y: number, facing: string }} player
 * @param {{ attackReach: number, attackWidth: number }} stats getPlayerStats result.
 * @returns {{ x: number, y: number, w: number, h: number }}
 */
export function playerAttackRect(player, { attackReach, attackWidth }) {
  const half = attackWidth / 2;
  switch (player.facing) {
    case "east":
      return { x: player.x, y: player.y - half, w: attackReach, h: attackWidth };
    case "west":
      return { x: player.x - attackReach, y: player.y - half, w: attackReach, h: attackWidth };
    case "north":
      return { x: player.x - half, y: player.y - attackReach, w: attackWidth, h: attackReach };
    default:
      return { x: player.x - half, y: player.y, w: attackWidth, h: attackReach };
  }
}

/**
 * Whether an attack started now, from where the player stands and faces, would hit the enemy's body.
 * Shared by the hit rule and the autopilot, so the autopilot never guesses differently from rules.
 * @returns {boolean}
 */
export function isEnemyInAttackRange(player, enemy, data) {
  const halfSize = data.enemyTypes[enemy.typeId].halfSize;
  return rectsOverlap(playerAttackRect(player, getPlayerStats(player, data)), bodyRect(enemy.x, enemy.y, halfSize));
}

/**
 * Whether a square body overlaps a telegraphed attack circle (grown by margin).
 * @param {{ x: number, y: number }} body Body centre.
 * @param {number} halfSize
 * @param {{ x: number, y: number, radius: number }|null} telegraph
 * @param {number} [margin]
 * @returns {boolean}
 */
export function isBodyInTelegraph(body, halfSize, telegraph, margin = 0) {
  if (!telegraph) return false;
  const nearestX = clamp(telegraph.x, body.x - halfSize, body.x + halfSize);
  const nearestY = clamp(telegraph.y, body.y - halfSize, body.y + halfSize);
  return Math.hypot(telegraph.x - nearestX, telegraph.y - nearestY) <= telegraph.radius + margin;
}

/**
 * Start the encounter whose trigger the player's centre is in: its event becomes in progress and the
 * enemy leaves "idle" for "approach". Nothing starts while another event (a dialogue) is in progress,
 * while an encounter is running, or once the encounter's event exists in state.
 * @param {{ story: object, world: object, player: object }} parts story is { progress, flags, events }.
 * @returns {{ story: object, world: object, events: object[] }}
 */
export function startEncounterIfEntered({ story, world, player }, data) {
  if (getActiveEncounter(world) || hasEventInProgress(story.events)) return { story, world, events: [] };
  const areaId = story.progress.areaId;
  for (const encounter of Object.values(data.encounters)) {
    if (encounter.areaId !== areaId || story.events[encounter.eventId] !== undefined) continue;
    if (!isInsideRect(player.x, player.y, encounter.trigger)) continue;
    const type = data.enemyTypes[encounter.enemy.typeId];
    const running = {
      id: encounter.id,
      status: ENCOUNTER_STATUS.ACTIVE,
      player: { hp: getPlayerStats(player, data).maxHp, attackPhase: PLAYER_ATTACK_PHASE.NONE, attackSteps: 0, invulnSteps: 0, flashSteps: 0 },
      enemy: {
        typeId: type.id,
        x: encounter.enemy.x,
        y: encounter.enemy.y,
        facing: encounter.enemy.facing,
        hp: type.hp,
        phase: ENEMY_PHASE.APPROACH,
        phaseSteps: 0,
        cooldownSteps: 0,
        invulnSteps: 0,
        flashSteps: 0,
        telegraph: null,
      },
    };
    return {
      story: { ...story, events: { ...story.events, [encounter.eventId]: { status: EVENT_STATUS.IN_PROGRESS } } },
      world: { ...world, encounter: running },
      events: [
        ruleEvent(RULE_EVENT.EVENT_STARTED, "INFO", { areaId, eventId: encounter.eventId, from: "not_started", to: EVENT_STATUS.IN_PROGRESS, cause: "encounter_entered" }),
        ruleEvent(RULE_EVENT.ENCOUNTER_STARTED, "INFO", { areaId, encounterId: encounter.id, eventId: encounter.eventId, enemyTypeId: type.id, playerHp: running.player.hp, enemyHp: type.hp }),
      ],
    };
  }
  return { story, world, events: [] };
}

/**
 * One logic step of a running encounter, in this fixed order (0036 section 4 item 1 and decision 8):
 *   1. timers; the player's attack (a requested attack starts; the windup ends in the hit step);
 *   2. enemy behaviour (move with the shared collision rule, windup, strike, recovery);
 *   3. hits: the player's first, then the enemy's (only if it is still standing);
 *   4. result: defeat completes the encounter's event, sets its flags and clears world in this same step;
 *      failure marks the encounter "failed" and reports encounter.failed once.
 * A failed encounter does nothing any more: the enemy stops and attack requests are ignored.
 * @param {{ story: object, world: object, player: object }} parts player is this step's moved player.
 * @param {boolean} attackRequested An attack intent arrived in this step.
 * @param {object} data Frozen game data.
 * @returns {{ story: object, world: object, events: object[] }}
 */
export function updateEncounter({ story, world, player }, attackRequested, data) {
  const running = getActiveEncounter(world);
  if (!running || running.status !== ENCOUNTER_STATUS.ACTIVE) return { story, world, events: [] };
  const areaId = story.progress.areaId;
  const combat = data.config.combat;
  const stats = getPlayerStats(player, data);
  const type = data.enemyTypes[running.enemy.typeId];
  const events = [];

  // 1. Timers and the player's attack.
  const fighter = { ...running.player, invulnSteps: countDown(running.player.invulnSteps), flashSteps: countDown(running.player.flashSteps) };
  let playerStrikes = false;
  if (fighter.attackPhase === PLAYER_ATTACK_PHASE.WINDUP) {
    fighter.attackSteps += 1;
    if (fighter.attackSteps >= stats.attackWindupSteps) {
      playerStrikes = true;
      fighter.attackPhase = PLAYER_ATTACK_PHASE.RECOVERY;
      fighter.attackSteps = 0;
    }
  } else if (fighter.attackPhase === PLAYER_ATTACK_PHASE.RECOVERY) {
    fighter.attackSteps += 1;
    if (fighter.attackSteps >= stats.attackRecoverySteps) {
      fighter.attackPhase = PLAYER_ATTACK_PHASE.NONE;
      fighter.attackSteps = 0;
    }
  } else if (attackRequested) {
    fighter.attackPhase = PLAYER_ATTACK_PHASE.WINDUP;
    fighter.attackSteps = 0;
  }

  // 2. Enemy behaviour.
  const area = data.areas[areaId];
  const behaved = behave(running.enemy, type, player, area, story.flags);
  let enemy = behaved.enemy;
  if (enemy.phase !== running.enemy.phase) {
    events.push(ruleEvent(RULE_EVENT.ENEMY_PHASE_CHANGED, "DEBUG", { areaId, encounterId: running.id, from: running.enemy.phase, to: enemy.phase }));
  }

  // 3. Hits. A body that is invulnerable takes no damage; each strike is judged in one step only.
  if (playerStrikes && enemy.invulnSteps === 0 && isEnemyInAttackRange(player, enemy, data)) {
    enemy = { ...enemy, hp: Math.max(0, enemy.hp - stats.attackDamage), invulnSteps: type.invulnSteps, flashSteps: combat.hitFlashSteps };
    events.push(ruleEvent(RULE_EVENT.COMBAT_HIT, "INFO", { areaId, encounterId: running.id, attacker: "player", target: type.id, damage: stats.attackDamage, hp: enemy.hp }));
  }
  if (behaved.strikes && enemy.hp > 0 && fighter.invulnSteps === 0 && isBodyInTelegraph(player, data.config.playerHalfSize, enemy.telegraph)) {
    fighter.hp = Math.max(0, fighter.hp - type.damage);
    fighter.invulnSteps = combat.playerInvulnSteps;
    fighter.flashSteps = combat.hitFlashSteps;
    events.push(ruleEvent(RULE_EVENT.COMBAT_HIT, "INFO", { areaId, encounterId: running.id, attacker: type.id, target: "player", damage: type.damage, hp: fighter.hp }));
  }

  // 4. Result.
  const encounter = data.encounters[running.id];
  if (enemy.hp === 0) {
    events.push(ruleEvent(RULE_EVENT.ENCOUNTER_COMPLETED, "INFO", { areaId, encounterId: running.id, eventId: encounter.eventId, playerHp: fighter.hp }));
    const done = completeEvent(story, data.events[encounter.eventId], data, "enemy_defeated");
    const { encounter: _cleared, ...rest } = world;
    return { story: done.story, world: rest, events: [...events, ...done.events] };
  }
  if (fighter.hp === 0) {
    events.push(ruleEvent(RULE_EVENT.ENCOUNTER_FAILED, "INFO", { areaId, encounterId: running.id, eventId: encounter.eventId, enemyHp: enemy.hp }));
    return { story, world: { ...world, encounter: { ...running, status: ENCOUNTER_STATUS.FAILED, player: fighter, enemy } }, events };
  }
  return { story, world: { ...world, encounter: { ...running, player: fighter, enemy } }, events };
}

/** Advance the enemy one step. strikes: this is the step its attack is judged. */
function behave(previous, type, player, area, flags) {
  const enemy = {
    ...previous,
    invulnSteps: countDown(previous.invulnSteps),
    flashSteps: countDown(previous.flashSteps),
    phaseSteps: previous.phaseSteps + 1,
  };
  switch (previous.phase) {
    case ENEMY_PHASE.WINDUP:
      // Stands still; the telegraphed area stays where it was set.
      if (enemy.phaseSteps >= type.windupSteps) return { enemy: { ...enemy, phase: ENEMY_PHASE.STRIKE, phaseSteps: 0 }, strikes: true };
      return { enemy, strikes: false };
    case ENEMY_PHASE.STRIKE:
      if (enemy.phaseSteps >= type.strikeSteps) return { enemy: { ...enemy, phase: ENEMY_PHASE.RECOVERY, phaseSteps: 0, telegraph: null }, strikes: false };
      return { enemy, strikes: false };
    case ENEMY_PHASE.RECOVERY:
      if (enemy.phaseSteps >= type.recoverySteps) {
        return { enemy: { ...enemy, phase: ENEMY_PHASE.APPROACH, phaseSteps: 0, cooldownSteps: type.cooldownSteps }, strikes: false };
      }
      return { enemy, strikes: false };
    default:
      return { enemy: approach(enemy, type, player, area, flags), strikes: false };
  }
}

function approach(enemy, type, player, area, flags) {
  const cooldownSteps = countDown(enemy.cooldownSteps);
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= type.attackStartDistance) {
    // Close enough: wait out the cooldown, then start the windup towards where the player stands now.
    if (cooldownSteps > 0) return { ...enemy, cooldownSteps };
    const [fx, fy] = distance > 0 ? [dx / distance, dy / distance] : FACING_VECTOR[enemy.facing];
    return {
      ...enemy,
      cooldownSteps,
      phase: ENEMY_PHASE.WINDUP,
      phaseSteps: 0,
      facing: facingFor(fx, fy, enemy.facing),
      telegraph: { x: enemy.x + fx * type.telegraphOffset, y: enemy.y + fy * type.telegraphOffset, radius: type.telegraphRadius },
    };
  }
  // The same collision rule as the player (SYS-MOVEMENT), including obstacles opened by flags.
  const moved = moveBody(enemy, { dx: dx / distance, dy: dy / distance }, { speed: type.speed, stepSeconds: STEP_SECONDS, halfSize: type.halfSize, area, flags });
  return { ...enemy, cooldownSteps, x: moved.x, y: moved.y, facing: facingFor(dx, dy, enemy.facing) };
}

function bodyRect(x, y, halfSize) {
  return { x: x - halfSize, y: y - halfSize, w: halfSize * 2, h: halfSize * 2 };
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function countDown(value) {
  return value > 0 ? value - 1 : 0;
}

function ruleEvent(type, level, context) {
  return { type, level, context };
}
