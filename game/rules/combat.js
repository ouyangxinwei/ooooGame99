/**
 * @module rules/combat
 * Responsibility: the minimum combat loop of 0036: starting an encounter when the player enters its
 *   trigger, the player's normal attack and skills, the enemy's step (rules/enemy-behaviours), hits
 *   with invulnerability, defeat (completes the encounter's event) and failure (pure state transitions).
 * Owns state: none (pure functions; the running encounter lives in GameState.world.encounter).
 * Public API: ENEMY_PHASE, ENCOUNTER_STATUS, PLAYER_ATTACK_PHASE, getActiveEncounter, isPlayerAttacking,
 *   isMovementLocked, startEncounterIfEntered, updateEncounter, playerAttackRect,
 *   isEnemyInAttackRange, isBodyInTelegraph, getActionStats
 * Depends on: rules/checkpoints, rules/constants, rules/enemy-behaviours, rules/enemy-turns, rules/fight-devices, rules/geometry,
 *   rules/movement, rules/player-stats, rules/skill-effects, rules/skill-tree, rules/stamina, rules/story
 *
 * State of a running encounter (0036 decision 8): world.encounter = { id, status, player, enemies, turn, devices? },
 * written only here, cleared ({} world) in the very step the last enemy is defeated, kept with status "failed" after a
 * failure until app/ replaces the whole state from a save. It is never saved: a checkpoint is not saveable
 * while world.encounter exists, and save validation rejects a non-empty world as a second guard.
 * - player: { hp, attackPhase: "none"|"windup"|"recovery", attackSteps, invulnSteps, flashSteps } and,
 *   once a skill was used (0140, 0152), skillCooldown, stamina (rules/stamina) and, while it runs, skillId of an
 *   attack, dash { dx, dy, speed, left } or braceSteps; blockSteps after damage was stopped; at a valve use { index, steps }, in its water sweep (rules/fight-devices)
 * - turn: rules/enemy-turns; null with a single enemy
 * - enemies: in the order of the data; one with hp 0 is defeated and does nothing any more. Each is { typeId, x, y, facing, hp, phase: "approach"|"windup"|"strike"|"recovery"|"change"|"swept", phaseSteps,
 *   cooldownSteps, invulnSteps, flashSteps, telegraph: null | { x, y, radius, front? } }, the own fields of its
 *   behaviour, after it blocked a blow guardSteps and, from its second form on, form (0147)
 * Health exists only during an encounter: every encounter starts at full health and none is carried out
 * (0036 decision 8). No random numbers: the same inputs always give the same fight.
 */
import { isInsideRect } from "./checkpoints.js";
import { EVENT_STATUS, RULE_EVENT } from "./constants.js";
import { ENEMY_BEHAVIOURS, ENEMY_PHASE, changeForm, endAttack, getForm, isExposed, keepInBounds } from "./enemy-behaviours.js";
import { getHoldDistance, isStanding, keepApart, startTurns, updateTurns } from "./enemy-turns.js";
import { DEVICE_PHASE, advanceDevices, findDeviceInReach, getFlood, isDeviceReady, moveSwept, startDevices, useDevice } from "./fight-devices.js";
import { isBodyInTelegraph } from "./geometry.js";
import { facingFor, moveBody } from "./movement.js";
import { getPlayerStats } from "./player-stats.js";
import { SKILL_ACTIONS, SKILL_EFFECTS, getSkillStats } from "./skill-effects.js";
import { getFightSkills, getSkill } from "./skill-tree.js";
import { addStamina, getStamina, refillStamina, useStamina } from "./stamina.js";
import { completeEvent, hasEventInProgress } from "./story.js";

export { ENEMY_PHASE, isBodyInTelegraph };

export const ENCOUNTER_STATUS = Object.freeze({ ACTIVE: "active", FAILED: "failed" });

export const PLAYER_ATTACK_PHASE = Object.freeze({ NONE: "none", WINDUP: "windup", RECOVERY: "recovery" });

/** @returns {object|null} The running (or failed, not yet restarted) encounter of the world partition. */
export function getActiveEncounter(world) {
  return world.encounter ?? null;
}

/** @returns {boolean} Whether the player's attack (windup or recovery) is in progress. */
export function isPlayerAttacking(world) {
  return (world.encounter?.player.attackPhase ?? PLAYER_ATTACK_PHASE.NONE) !== PLAYER_ATTACK_PHASE.NONE;
}

/** @returns {boolean} The player cannot walk: attacking, dashing, at a valve, carried by water, or the encounter has failed. */
export function isMovementLocked(world) {
  const { dash, use, sweep } = world.encounter?.player ?? {};
  return isPlayerAttacking(world) || dash !== undefined || use !== undefined || sweep !== undefined || world.encounter?.status === ENCOUNTER_STATUS.FAILED;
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
export function isEnemyInAttackRange(player, enemy, data, stats = getPlayerStats(player, data)) {
  const halfSize = data.enemyTypes[enemy.typeId].halfSize;
  return rectsOverlap(playerAttackRect(player, stats), bodyRect(enemy.x, enemy.y, halfSize));
}

/** The player's numbers for what the fighter is doing: the normal attack, or the skill while it runs. */
export function getActionStats(player, fighter, data) {
  const stats = getPlayerStats(player, data);
  return fighter.skillId ? getSkillStats(stats, getSkill(player.build, fighter.skillId, data)) : stats;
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
    const enemies = encounter.enemies.map((place) => ({
      typeId: place.typeId,
      x: place.x,
      y: place.y,
      facing: place.facing,
      hp: getForm({}, data.enemyTypes[place.typeId]).hp,
      phase: ENEMY_PHASE.APPROACH,
      phaseSteps: 0,
      cooldownSteps: 0,
      invulnSteps: 0,
      flashSteps: 0,
      telegraph: null,
    }));
    const [first] = enemies;
    const running = {
      id: encounter.id,
      status: ENCOUNTER_STATUS.ACTIVE,
      player: { hp: getPlayerStats(player, data).maxHp, attackPhase: PLAYER_ATTACK_PHASE.NONE, attackSteps: 0, invulnSteps: 0, flashSteps: 0 },
      enemies,
      turn: startTurns(enemies),
      ...startDevices(encounter),
    };
    return {
      story: { ...story, events: { ...story.events, [encounter.eventId]: { status: EVENT_STATUS.IN_PROGRESS } } },
      world: { ...world, encounter: running },
      events: [
        ruleEvent(RULE_EVENT.EVENT_STARTED, "INFO", { areaId, eventId: encounter.eventId, from: "not_started", to: EVENT_STATUS.IN_PROGRESS, cause: "encounter_entered" }),
        ruleEvent(RULE_EVENT.ENCOUNTER_STARTED, "INFO", { areaId, encounterId: encounter.id, eventId: encounter.eventId, enemyTypeId: first.typeId, playerHp: running.player.hp, enemyHp: first.hp, ...(enemies.length > 1 ? { enemyCount: enemies.length } : {}), ...hintOf(encounter.startHint) }),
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
 * @param {null|{ dx: number, dy: number }} parts.direction Where the player is pushing, for a dash.
 * @param {null|"attack"|"skill"|"carried_skill"|"operate"} action What the player asked for in this step. A skill the player
 *   does not have or that follows too soon does nothing; one without enough stamina is reported.
 * @param {object} data Frozen game data.
 * @returns {{ story: object, world: object, player: object, events: object[] }} A dash moves the player.
 */
export function updateEncounter({ story, world, player, direction = null }, action, data) {
  const running = getActiveEncounter(world);
  if (!running || running.status !== ENCOUNTER_STATUS.ACTIVE) return { story, world, player, events: [] };
  const areaId = story.progress.areaId;
  const combat = data.config.combat;
  const encounter = data.encounters[running.id];
  const events = [];

  // 1. Timers and the player's attack.
  let fighter = { ...running.player, invulnSteps: countDown(running.player.invulnSteps), flashSteps: countDown(running.player.flashSteps) };
  for (const key of ["skillCooldown", "braceSteps", "blockSteps"]) if (fighter[key] > 0) fighter[key] -= 1;
  const area = data.areas[areaId];
  const { flags } = story;
  const stats = getActionStats(player, fighter, data);
  fighter = refillStamina(fighter, stats.staminaRegenBonus, data);
  const usedSkill = fighter.skillId ? getSkill(player.build, fighter.skillId, data) : null;
  let playerStrikes = false;
  let { devices } = running;
  if (devices) {
    devices = advanceDevices(devices, data.config.fightDevices);
    devices.forEach(({ phase }, i) => {
      if (phase === DEVICE_PHASE.FLOWING && running.devices[i].phase !== phase) events.push(ruleEvent(RULE_EVENT.DEVICE_FLOWING, "INFO", { areaId, encounterId: running.id, deviceId: encounter.devices[i].id }));
    });
    const flood = fighter.sweep ? null : getFlood(player, data.config.playerHalfSize, { devices }, encounter, data.config.fightDevices);
    if (flood) {
      // Whatever the player was doing ends here.
      const { dash: _dash, use: _use, skillId: _skill, braceSteps: _brace, ...rest } = fighter;
      fighter = { ...rest, attackPhase: PLAYER_ATTACK_PHASE.NONE, attackSteps: 0, sweep: flood };
      events.push(ruleEvent(RULE_EVENT.COMBAT_SWEPT, "INFO", { areaId, encounterId: running.id, target: "player" }));
    }
  }
  if (fighter.sweep) {
    player = moveSwept(player, fighter.sweep, { halfSize: data.config.playerHalfSize, area, flags, config: data.config.fightDevices });
    const { sweep, ...rest } = fighter;
    fighter = sweep.left > 1 ? { ...rest, sweep: { ...sweep, left: sweep.left - 1 } } : rest;
  } else if (fighter.use) {
    const { useSteps, useEndSteps } = data.config.fightDevices;
    const steps = fighter.use.steps + 1;
    if (steps === useSteps) devices = useDevice(devices, fighter.use.index);
    const { use, ...rest } = fighter;
    fighter = steps < useSteps + useEndSteps ? { ...rest, use: { ...use, steps } } : rest;
  } else if (fighter.attackPhase === PLAYER_ATTACK_PHASE.WINDUP) {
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
      delete fighter.skillId;
    }
  } else if (fighter.dash) {
    ({ player, fighter } = dashOn(player, fighter, { area, flags, halfSize: data.config.playerHalfSize }));
  } else if (action === "skill" || action === "carried_skill") {
    const skill = getFightSkills(player, data)[action === "skill" ? "weapon" : "carried"];
    if (skill && !(fighter.skillCooldown > 0)) {
      const context = { areaId, encounterId: running.id, skillId: skill.id };
      if (getStamina(fighter, data) < skill.staminaCost) events.push(ruleEvent(RULE_EVENT.SKILL_REJECTED, "INFO", { ...context, reason: "no_stamina" }));
      else {
        fighter = { ...useStamina(fighter, skill.staminaCost, data), skillCooldown: combat.skillGapSteps, ...SKILL_ACTIONS[skill.action](skill, direction ?? FACING_VECTOR[player.facing]) };
        events.push(ruleEvent(RULE_EVENT.SKILL_STARTED, "INFO", context));
      }
    }
  } else if (action === "operate") {
    const index = findDeviceInReach({ running, player }, data);
    const context = { areaId, encounterId: running.id, deviceId: encounter.devices?.[index]?.id };
    if (index >= 0 && !isDeviceReady(devices[index])) events.push(ruleEvent(RULE_EVENT.DEVICE_REJECTED, "INFO", { ...context, hint: data.text.hints.deviceEmpty }));
    else if (index >= 0) {
      fighter.use = { index, steps: 0 };
      events.push(ruleEvent(RULE_EVENT.DEVICE_USED, "INFO", context));
    }
  } else if (action === "attack") {
    fighter.attackPhase = PLAYER_ATTACK_PHASE.WINDUP;
    fighter.attackSteps = 0;
    events.push(ruleEvent(RULE_EVENT.ATTACK_STARTED, "DEBUG", { areaId, encounterId: running.id }));
  }

  // 2. Enemy behaviour, in the order of the data. Where the log names one of several, index tells which.
  const { bounds } = encounter;
  const which = (index) => (running.enemies.length > 1 ? { index } : {});
  const strikes = [];
  let enemies = running.enemies.map((before, index) => {
    if (!isStanding(before)) return before;
    const type = getForm(before, data.enemyTypes[before.typeId]);
    const flood = devices && before.phase !== ENEMY_PHASE.SWEPT && before.phase !== ENEMY_PHASE.CHANGE ? getFlood(before, type.halfSize, { devices }, encounter, data.config.fightDevices) : null;
    if (flood) events.push(ruleEvent(RULE_EVENT.COMBAT_SWEPT, "INFO", { areaId, encounterId: running.id, target: type.id, ...which(index) }));
    const holdDistance = getHoldDistance(running.turn, running.enemies, index, combat, data.enemyTypes);
    const behaved = flood || before.phase === ENEMY_PHASE.SWEPT
      ? { enemy: beSwept(before, flood, type, { area, flags, bounds, config: data.config.fightDevices }), strikes: false }
      : ENEMY_BEHAVIOURS[type.behaviour](before, type, { player, playerHalfSize: data.config.playerHalfSize, area, flags, bounds, holdDistance });
    let { enemy } = behaved;
    if (enemy.guardSteps > 0) enemy = { ...enemy, guardSteps: enemy.guardSteps - 1 };
    if (enemy.phase !== before.phase) {
      events.push(ruleEvent(RULE_EVENT.ENEMY_PHASE_CHANGED, "DEBUG", { areaId, encounterId: running.id, from: before.phase, to: enemy.phase, ...which(index) }));
    }
    if (enemy.late && !before.late) events.push(ruleEvent(RULE_EVENT.ENCOUNTER_STAGE_CHANGED, "INFO", { areaId, encounterId: running.id, enemyHp: enemy.hp }));
    strikes[index] = behaved.strikes;
    return enemy;
  });

  // 3. Hits: the player's blow first, on every enemy in its area. A body that is invulnerable takes no damage;
  // each strike is judged in one step only. An enemy that is not open to blows (its type's hurtPhases) blocks
  // them, which is reported and shown.
  if (playerStrikes) {
    enemies = enemies.map((enemy, index) => {
      if (!isStanding(enemy) || !isEnemyInAttackRange(player, enemy, data, stats)) return enemy;
      const type = getForm(enemy, data.enemyTypes[enemy.typeId]);
      if (!isExposed(enemy, type, player)) {
        events.push(ruleEvent(RULE_EVENT.COMBAT_BLOCKED, "INFO", { areaId, encounterId: running.id, attacker: "player", target: type.id, ...which(index) }));
        return { ...enemy, guardSteps: combat.hitFlashSteps };
      }
      if (enemy.invulnSteps !== 0) return enemy;
      const hit = { ...enemy, hp: Math.max(0, enemy.hp - stats.attackDamage), invulnSteps: type.invulnSteps, flashSteps: combat.hitFlashSteps };
      events.push(ruleEvent(RULE_EVENT.COMBAT_HIT, "INFO", { areaId, encounterId: running.id, attacker: "player", target: type.id, damage: stats.attackDamage, hp: hit.hp, ...(usedSkill ? { skillId: usedSkill.id } : {}), ...which(index) }));
      const changed = hit.hp === 0 ? changeForm(hit, type) : null;
      if (changed) {
        // The end of one health bar is not the end of the fight: the next form begins, and the player recovers a little.
        fighter.hp = Math.min(stats.maxHp, fighter.hp + combat.formChangeHeal);
        events.push(ruleEvent(RULE_EVENT.ENCOUNTER_FORM_CHANGED, "INFO", { areaId, encounterId: running.id, form: changed.form, enemyHp: changed.hp, playerHp: fighter.hp, ...hintOf(getForm(changed, type).hint) }));
        return changed;
      }
      if (!usedSkill?.effect || hit.hp === 0) return hit;
      return keepInBounds(SKILL_EFFECTS[usedSkill.effect.kind](hit, usedSkill.effect, { type, player, area, flags }), bounds);
    });
    if (usedSkill?.staminaOnHit && events.some(({ type }) => type === RULE_EVENT.COMBAT_HIT)) fighter = addStamina(fighter, usedSkill.staminaOnHit, data);
  }
  enemies.forEach((enemy, index) => {
    if (!strikes[index] || !isStanding(enemy) || fighter.invulnSteps > 0 || !isBodyInTelegraph(player, data.config.playerHalfSize, enemy.telegraph)) return;
    const type = getForm(enemy, data.enemyTypes[enemy.typeId]);
    if (fighter.braceSteps > 0) {
      Object.assign(fighter, { braceSteps: 0, blockSteps: combat.hitFlashSteps });
      events.push(ruleEvent(RULE_EVENT.COMBAT_BLOCKED, "INFO", { areaId, encounterId: running.id, attacker: type.id, target: "player", ...which(index) }));
      return;
    }
    fighter.hp = Math.max(0, fighter.hp - type.damage);
    fighter.invulnSteps = combat.playerInvulnSteps;
    fighter.flashSteps = combat.hitFlashSteps;
    events.push(ruleEvent(RULE_EVENT.COMBAT_HIT, "INFO", { areaId, encounterId: running.id, attacker: type.id, target: "player", damage: type.damage, hp: fighter.hp, ...which(index) }));
  });
  enemies = keepApart(enemies, { turn: running.turn, types: data.enemyTypes, area, flags, bounds });
  const turn = updateTurns(running.turn, running.enemies, enemies, player, combat, data.enemyTypes);

  // 4. Result.
  if (!enemies.some(isStanding)) {
    events.push(ruleEvent(RULE_EVENT.ENCOUNTER_COMPLETED, "INFO", { areaId, encounterId: running.id, eventId: encounter.eventId, playerHp: fighter.hp, ...hintOf(encounter.doneHint) }));
    const done = completeEvent(story, data.events[encounter.eventId], data, "enemy_defeated");
    const { encounter: _cleared, ...rest } = world;
    return { story: done.story, world: rest, player, events: [...events, ...done.events] };
  }
  const next = { ...running, player: fighter, enemies, turn, ...(devices ? { devices } : {}) };
  if (fighter.hp === 0) {
    const enemyHp = enemies.reduce((sum, enemy) => sum + enemy.hp, 0);
    events.push(ruleEvent(RULE_EVENT.ENCOUNTER_FAILED, "INFO", { areaId, encounterId: running.id, eventId: encounter.eventId, enemyHp }));
    return { story, world: { ...world, encounter: { ...next, status: ENCOUNTER_STATUS.FAILED } }, player, events };
  }
  return { story, world: { ...world, encounter: next }, player, events };
}

/**
 * An enemy in the water, one step later: carried along, then standing still and open until sweptSteps are over. What
 * it was doing is given up. flood is set in its first step only.
 */
function beSwept(before, flood, type, { area, flags, bounds, config }) {
  const { sweep, sweptSteps, sweptFrom, ...rest } = flood
    ? { ...before, phase: ENEMY_PHASE.SWEPT, phaseSteps: -1, telegraph: null, sweep: flood, sweptSteps: flood.left + config.stunSteps, sweptFrom: before.phase }
    : before;
  const enemy = { ...rest, phaseSteps: rest.phaseSteps + 1, invulnSteps: countDown(rest.invulnSteps), flashSteps: countDown(rest.flashSteps) };
  if (enemy.phaseSteps >= sweptSteps) return endAttack({ ...enemy, phase: ENEMY_PHASE.APPROACH, phaseSteps: 0, cooldownSteps: type.cooldownSteps }, type, sweptFrom);
  const moved = enemy.phaseSteps < sweep.left ? moveSwept(enemy, sweep, { halfSize: type.halfSize, area, flags, config }) : enemy;
  return { ...keepInBounds(moved, bounds), sweep, sweptSteps, sweptFrom };
}

const FACING_VECTOR = Object.freeze({ east: { dx: 1, dy: 0 }, west: { dx: -1, dy: 0 }, north: { dx: 0, dy: -1 }, south: { dx: 0, dy: 1 } });

/** One step of a dash. It ends after its steps, or where something is in the way. */
function dashOn(player, { dash, ...fighter }, { area, flags, halfSize }) {
  const moved = moveBody(player, dash, { speed: dash.speed, stepSeconds: 1, halfSize, area, flags });
  const stopped = Math.hypot(moved.x - player.x, moved.y - player.y) < dash.speed - 0.001;
  const left = dash.left - 1;
  return {
    player: { ...player, x: moved.x, y: moved.y, moving: true, facing: facingFor(dash.dx, dash.dy, player.facing) },
    fighter: stopped || left === 0 ? fighter : { ...fighter, dash: { ...dash, left } },
  };
}

function bodyRect(x, y, halfSize) {
  return { x: x - halfSize, y: y - halfSize, w: halfSize * 2, h: halfSize * 2 };
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** A line for the player, shown by app/ with the event that carries it. */
function hintOf(hint) {
  return hint ? { hint } : {};
}

function countDown(value) {
  return value > 0 ? value - 1 : 0;
}

function ruleEvent(type, level, context) {
  return { type, level, context };
}
