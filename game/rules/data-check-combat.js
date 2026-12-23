/**
 * @module rules/data-check-combat
 * Responsibility: consistency checks for the combat data of 0036: player combat numbers, weapons, skills, enemy types,
 *   encounters and their events, combat plan steps and the numbers the autopilot's win depends on.
 * Owns state: none.
 * Public API: checkCombatData(data) -> string[] problems
 * Depends on: rules/checkpoints, rules/constants, rules/enemy-behaviours, rules/fight-devices, rules/geometry, rules/movement,
 *   rules/skill-effects
 */
import { isInsideRect } from "./checkpoints.js";
import { STEP_SECONDS } from "./constants.js";
import { ENEMY_BEHAVIOURS, getForm } from "./enemy-behaviours.js";
import { checkFightDevices } from "./fight-devices.js";
import { rectsOverlap } from "./geometry.js";
import { isBodyBlocked } from "./movement.js";
import { SKILL_ACTIONS, SKILL_EFFECTS } from "./skill-effects.js";

const PLAYER_NUMBERS = ["playerHp", "waitDistance", "staminaMax", "formChangeHeal"];
const PLAYER_STEPS = ["playerInvulnSteps", "hitFlashSteps", "turnGapSteps", "turnTimeoutSteps", "staminaRegenSteps", "skillGapSteps"];
const WEAPON_NUMBERS = ["attackReach", "attackWidth", "attackDamage"];
const WEAPON_STEPS = ["attackWindupSteps", "attackRecoverySteps"];
const ENEMY_NUMBERS = ["hp", "speed", "halfSize", "damage"];
const ENEMY_STEPS = ["cooldownSteps", "invulnSteps"];
const ATTACK_NUMBERS = ["attackStartDistance"];
const AREA_NUMBERS = { circle: ["telegraphRadius"], lane: ["laneLength", "laneWidth"] };
const ATTACK_STEPS = ["windupSteps", "strikeSteps", "recoverySteps"];
// More at once would not be readable (combat design section 3.1).
const MAX_ENEMIES = 3;
const FACINGS = new Set(["east", "west", "north", "south"]);

/**
 * @param {object} data Assembled game data.
 * @returns {string[]}
 */
export function checkCombatData(data) {
  const problems = [];
  const config = data.config ?? {};
  const combat = config.combat ?? {};
  for (const key of PLAYER_NUMBERS) {
    if (!(combat[key] > 0)) problems.push(`config.combat.${key} must be positive`);
  }
  for (const key of PLAYER_STEPS) {
    if (!(Number.isInteger(combat[key]) && combat[key] > 0)) problems.push(`config.combat.${key} must be a positive integer`);
  }
  const weapons = Object.values(data.weapons ?? {});
  problems.push(...checkSkills(data));
  for (const weapon of weapons) {
    if (!weapon.name) problems.push(`weapon ${weapon.id}: name is missing`);
    for (const key of WEAPON_NUMBERS) {
      if (!(weapon[key] > 0)) problems.push(`weapon ${weapon.id}: ${key} must be positive`);
    }
    for (const key of WEAPON_STEPS) {
      if (!(Number.isInteger(weapon[key]) && weapon[key] > 0)) problems.push(`weapon ${weapon.id}: ${key} must be a positive integer`);
    }
  }
  const autopilot = config.autopilot ?? {};
  if (!(Number.isInteger(autopilot.encounterStuckSteps) && autopilot.encounterStuckSteps > 0)) {
    problems.push("config.autopilot.encounterStuckSteps must be a positive integer");
  }
  if (!(autopilot.dodgeMargin >= 0)) problems.push("config.autopilot.dodgeMargin must not be negative");
  if (!(autopilot.keepDistance > 0)) problems.push("config.autopilot.keepDistance must be positive");

  for (const type of Object.values(data.enemyTypes ?? {})) {
    if (!Object.hasOwn(ENEMY_BEHAVIOURS, type.behaviour)) problems.push(`enemy type ${type.id}: unknown behaviour ${type.behaviour}`);
    const forms = getForms(type);
    for (const key of ENEMY_NUMBERS) {
      if (!forms.every((form) => Number.isFinite(form[key]) && form[key] > 0)) problems.push(`enemy type ${type.id}: ${key} must be positive`);
    }
    if (type.forms) problems.push(...checkForms(type));
    if (type.keepAway !== undefined && !(type.keepAway > 0 && type.keepAway < type.attackStartDistance && Number.isInteger(type.backOffSteps) && type.backOffSteps >= 0)) {
      problems.push(`enemy type ${type.id}: keepAway must lie below attackStartDistance and needs backOffSteps, 0 or more`);
    }
    for (const key of ENEMY_STEPS) {
      if (!forms.every((form) => Number.isInteger(form[key]) && form[key] > 0)) problems.push(`enemy type ${type.id}: ${key} must be a positive integer`);
    }
    if (type.attacks) for (const form of forms) problems.push(...checkAttackRounds(form));
    // An enemy without a list of attacks has its only one in the type itself.
    for (const [attackId, attack] of Object.entries(type.attacks ?? { "": type })) {
      const where = `enemy type ${type.id}${attackId && ` attack ${attackId}`}`;
      for (const key of [...ATTACK_NUMBERS, ...AREA_NUMBERS[attack.laneLength === undefined ? "circle" : "lane"]]) {
        if (!(attack[key] > 0)) problems.push(`${where}: ${key} must be positive`);
      }
      if (attack.telegraphInner !== undefined && !(attack.telegraphInner > getRingMargin(config) && attack.telegraphInner < attack.telegraphRadius && attack.telegraphOffset === 0 && !attack.telegraphHalf && !attack.aimsAtPlayer)) {
        problems.push(`${where}: telegraphInner needs a whole circle round the enemy, and room for the player inside it`);
      }
      if (attack.telegraphHalf !== undefined && attack.telegraphHalf !== true) problems.push(`${where}: telegraphHalf can only be true`);
      if (attack.laneLength === undefined && !attack.aimsAtPlayer && !(attack.telegraphOffset >= 0)) problems.push(`${where}: telegraphOffset must not be negative`);
      for (const key of ATTACK_STEPS) {
        if (!(Number.isInteger(attack[key]) && attack[key] > 0)) problems.push(`${where}: ${key} must be a positive integer`);
      }
      for (const weapon of weapons) problems.push(...checkAutopilotCanWin(where, { ...type, ...attack }, weapon, config));
    }
  }

  for (const encounter of Object.values(data.encounters ?? {})) problems.push(...checkEncounter(encounter, data));
  for (const event of Object.values(data.events ?? {})) {
    if (event.kind !== "encounter") continue;
    const encounter = Object.hasOwn(data.encounters ?? {}, event.encounterId) ? data.encounters[event.encounterId] : null;
    if (!encounter || encounter.eventId !== event.id) problems.push(`event ${event.id}: encounter ${event.encounterId} is missing or not linked to it`);
    else if (encounter.areaId !== event.areaId) problems.push(`event ${event.id}: area ${event.areaId} is not the encounter's area`);
  }

  for (const plan of Object.values(data.autopilotPlans ?? {})) {
    (plan.steps ?? []).forEach((step, index) => {
      if (step.kind !== "combat") return;
      const where = `plan ${plan.id} step ${index}`;
      const encounter = Object.hasOwn(data.encounters ?? {}, step.encounterId) ? data.encounters[step.encounterId] : null;
      if (!encounter || encounter.areaId !== plan.areaId) problems.push(`${where}: encounter ${step.encounterId} is missing or in another area`);
      else if (encounter.eventId !== step.eventId) problems.push(`${where}: event ${step.eventId} is not the encounter's event`);
      if (plan.steps[index - 1]?.kind !== "walk") problems.push(`${where}: a combat step must follow a walk step`);
    });
  }

  for (const checkpoint of Object.values(data.checkpoints ?? {})) {
    for (const flagId of checkpoint.requiresFlags ?? []) {
      if (!Object.hasOwn(data.flags ?? {}, flagId)) problems.push(`checkpoint ${checkpoint.id}: required flag ${flagId} is missing`);
    }
  }
  return problems;
}

const SKILL_NUMBERS = { attack: WEAPON_STEPS, dash: ["distance", "steps"], brace: ["steps"] };

function checkSkills(data) {
  const problems = [];
  const isPositive = (value) => Number.isInteger(value) && value > 0;
  const most = data.config?.combat?.staminaMax;
  for (const skill of Object.values(data.skills ?? {})) {
    const where = `skill ${skill.id}`;
    if (!skill.name) problems.push(`${where}: name is missing`);
    if (!Object.hasOwn(SKILL_ACTIONS, skill.action)) problems.push(`${where}: unknown action ${skill.action}`);
    if (!isPositive(skill.staminaCost) || skill.staminaCost > most) problems.push(`${where}: staminaCost must be a whole number between 1 and staminaMax`);
    for (const key of SKILL_NUMBERS[skill.action] ?? []) if (!isPositive(skill[key])) problems.push(`${where}: ${key} must be a positive integer`);
    if (skill.action === "attack") {
      if (!(Number.isInteger(skill.damageBonus) && skill.damageBonus >= 0)) problems.push(`${where}: damageBonus must be a whole number, 0 or more`);
      for (const key of ["attackReach", "attackWidth"]) if (skill[key] !== undefined && !(skill[key] > 0)) problems.push(`${where}: ${key} must be positive`);
    }
    if (skill.effect && !Object.hasOwn(SKILL_EFFECTS, skill.effect.kind)) problems.push(`${where}: unknown effect ${skill.effect.kind}`);
    if (skill.effect?.kind === "push" && !(skill.effect.distance > 0)) problems.push(`${where}: push distance must be positive`);
  }
  for (const weapon of Object.values(data.weapons ?? {})) {
    if (weapon.skillId !== undefined && !Object.hasOwn(data.skills ?? {}, weapon.skillId)) problems.push(`weapon ${weapon.id}: skill ${weapon.skillId} is missing`);
  }
  return problems;
}

/** The type once for each of its forms; most have only the one. */
function getForms(type) {
  return (Array.isArray(type.forms) ? type.forms : [null]).map((_, form) => getForm({ form }, type));
}

/** A boss that changes (0147): each new form brings an attack the ones before did not have (combat design 5.2). */
function checkForms(type) {
  const problems = [];
  const where = `enemy type ${type.id}`;
  if (!Array.isArray(type.forms) || type.forms.length < 2) problems.push(`${where}: forms needs a list of at least two`);
  // Without a list of attacks no form could bring a new one.
  if (!type.attacks || type.behaviour !== "guardian") problems.push(`${where}: forms need attacks and a behaviour that goes through them`);
  if (!getForms(type).every((form) => Number.isInteger(form.changeSteps) && form.changeSteps > 0)) problems.push(`${where}: changeSteps must be a positive integer`);
  const known = new Set();
  getForms(type).forEach(({ pattern = [], latePattern = [] }, form) => {
    const attacks = [...pattern, ...latePattern];
    if (form > 0 && attacks.every((id) => known.has(id))) problems.push(`${where}: form ${form} brings no new attack`);
    for (const id of attacks) known.add(id);
  });
  return problems;
}

/** The rounds of an enemy with several attacks: known attacks, and an end to every chain. */
function checkAttackRounds(type) {
  const problems = [];
  const where = `enemy type ${type.id}`;
  // The second round is optional.
  const hasLate = type.latePattern !== undefined || type.lateHp !== undefined;
  for (const name of hasLate ? ["pattern", "latePattern"] : ["pattern"]) {
    const pattern = type[name] ?? [];
    if (pattern.length === 0) problems.push(`${where}: ${name} is empty`);
    for (const id of pattern) if (!Object.hasOwn(type.attacks, id)) problems.push(`${where}: ${name} names unknown attack ${id}`);
    if (pattern.length > 0 && pattern.every((id) => type.attacks[id]?.chained)) problems.push(`${where}: ${name} never leaves an opening`);
  }
  if (hasLate && !(type.lateHp > 0 && type.lateHp < type.hp)) problems.push(`${where}: lateHp must lie between 0 and hp`);
  if (!(Number.isInteger(type.hitRecoverySteps) && type.hitRecoverySteps > 0)) problems.push(`${where}: hitRecoverySteps must be a positive integer`);
  if (!(type.hurtPhases?.includes("recovery"))) problems.push(`${where}: hurtPhases must include recovery, where the autopilot attacks`);
  return problems;
}

/**
 * The autopilot's fixed fight wins only if the numbers allow it (0036 decision 5):
 * - the windup lasts long enough to walk out of the attack area from the worst place (the enemy's centre);
 * - a windup never starts while the player is locked in its own attack (cooldown covers one attack);
 * - the recovery lasts longer than the player's attack windup, so a counter-attack can land.
 */
function checkAutopilotCanWin(attackWhere, type, weapon, config) {
  const problems = [];
  const where = `${attackWhere} against ${weapon.id}`;
  const reach = type.laneLength ? type.laneWidth / 2 : (type.aimsAtPlayer ? 0 : type.telegraphOffset) + type.telegraphRadius;
  // Out of a ring by the shorter way, in or out: the worst place lies between the two.
  const escape = type.telegraphInner ? (type.telegraphRadius - type.telegraphInner) / 2 + getRingMargin(config) : reach + config.playerHalfSize + (config.autopilot?.dodgeMargin ?? 0);
  const walked = type.windupSteps * config.playerSpeed * STEP_SECONDS;
  if (!(walked >= escape)) problems.push(`${where}: windup (${walked} units of walking) is too short to leave the attack area (${escape})`);
  if (!(type.cooldownSteps > weapon.attackWindupSteps + weapon.attackRecoverySteps)) {
    problems.push(`${where}: cooldownSteps must be longer than the player's whole attack`);
  }
  if (!(type.recoverySteps > weapon.attackWindupSteps)) problems.push(`${where}: recoverySteps must be longer than the player's attack windup`);
  return problems;
}

/** How far the player's centre must be from the edge of a ring to stand clear of it. */
function getRingMargin(config) {
  return config.playerHalfSize * Math.SQRT2 + (config.autopilot?.dodgeMargin ?? 0);
}

/** Trigger and enemy inside one reserved space (0035 decision 3), enemy free, no checkpoint in the trigger. */
function checkEncounter(encounter, data) {
  const problems = [];
  const where = `encounter ${encounter.id}`;
  const area = data.areas?.[encounter.areaId];
  if (!area) return [`${where}: area ${encounter.areaId} is missing`];
  const event = Object.hasOwn(data.events ?? {}, encounter.eventId) ? data.events[encounter.eventId] : null;
  if (!event || event.kind !== "encounter" || event.encounterId !== encounter.id) problems.push(`${where}: event ${encounter.eventId} is missing or not its encounter event`);
  else if (!(event.onComplete?.setFlags?.length > 0)) problems.push(`${where}: event ${event.id} sets no flag`);
  const t = encounter.trigger;
  const space = (area.reservedSpaces ?? []).find((s) => t && contains(s, t));
  if (!t || !(t.w > 0 && t.h > 0)) problems.push(`${where}: trigger must be a non-empty rect`);
  else if (!space) problems.push(`${where}: trigger must lie inside a reserved space of ${area.id}`);
  const enemies = encounter.enemies ?? [];
  if (enemies.length < 1 || enemies.length > MAX_ENEMIES) problems.push(`${where}: needs 1 to ${MAX_ENEMIES} enemies`);
  enemies.forEach((enemy, index) => {
    const type = Object.hasOwn(data.enemyTypes ?? {}, enemy.typeId) ? data.enemyTypes[enemy.typeId] : null;
    if (!type) {
      problems.push(`${where}: enemy type ${enemy.typeId} is missing`);
    } else if (!Number.isFinite(enemy.x) || !Number.isFinite(enemy.y) || isBodyBlocked(enemy.x, enemy.y, type.halfSize, area)) {
      problems.push(`${where}: enemy start position is blocked or invalid`);
    } else if (space && !contains(space, { x: enemy.x - type.halfSize, y: enemy.y - type.halfSize, w: type.halfSize * 2, h: type.halfSize * 2 })) {
      problems.push(`${where}: enemy must start inside the reserved space ${space.id}`);
    }
    if (type?.forms && enemies.length > 1) problems.push(`${where}: an enemy with several forms must be alone`);
    if (type && !isApart(enemy, type, enemies.slice(0, index), data)) problems.push(`${where}: enemies must not start on top of each other`);
    if (encounter.bounds && !isInsideRect(enemy.x, enemy.y, encounter.bounds)) problems.push(`${where}: enemy must start inside its bounds`);
    if (!FACINGS.has(enemy.facing)) problems.push(`${where}: enemy facing is invalid`);
  });
  if (enemies.filter(({ typeId }) => data.enemyTypes?.[typeId]?.waitsFar).length > 1) problems.push(`${where}: only one enemy may attack from afar`);
  problems.push(...checkFightDevices(encounter, data));
  for (const checkpoint of Object.values(data.checkpoints ?? {})) {
    if (checkpoint.areaId !== area.id || !t) continue;
    if ((checkpoint.trigger && rectsOverlap(checkpoint.trigger, t)) || isInsideRect(checkpoint.position.x, checkpoint.position.y, t)) {
      problems.push(`${where}: checkpoint ${checkpoint.id} lies in the trigger`);
    }
  }
  return problems;
}

function isApart(enemy, type, others, data) {
  return others.every((other) => Math.hypot(other.x - enemy.x, other.y - enemy.y) >= type.halfSize + (data.enemyTypes?.[other.typeId]?.halfSize ?? 0));
}

function contains(outer, inner) {
  return inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h;
}
