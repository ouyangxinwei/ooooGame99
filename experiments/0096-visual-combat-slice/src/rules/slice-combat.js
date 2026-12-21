/**
 * @module rules/slice-combat
 * Responsibility: EXPERIMENTAL 0096 combat: the player's normal attack and burst skill, the monster's
 *   approach / telegraphed strike / recovery / hurt / death behaviour, hits, HP and defeat.
 * Owns state: none (pure functions returning new player/monster objects plus events).
 * Public API: updatePlayer(state, intents, config), updateMonster(state, config)
 * Depends on: rules/slice-state, game/rules/movement (moveBody, facingFor),
 *   game/rules/combat (playerAttackRect, isBodyInTelegraph), game/rules/constants (STEP_SECONDS)
 *
 * Reuse decision (0096 §4 "do not copy rules"): movement/collision and the attack-rectangle and
 * telegraph-circle geometry are imported from the formal game/rules as pure functions. The formal
 * encounter flow (rules/combat updateEncounter) is not reused: it is bound to story events, checkpoints
 * and save safety that this isolated slice must not touch, and it has no skill. Damage here is decided
 * only by rule geometry and step counters; animation frames never decide a hit.
 */
import { isBodyInTelegraph, playerAttackRect } from "../../../../game/rules/combat.js";
import { STEP_SECONDS } from "../../../../game/rules/constants.js";
import { facingFor, moveBody } from "../../../../game/rules/movement.js";
import { MONSTER_AI, OUTCOME, PLAYER_ACTION, SLICE_EVENT, monsterType, sceneArea } from "./slice-state.js";

/**
 * Advance the player one step. A locked action (attack, skill, hit, death) ignores new intents.
 * @param {object} state Current slice state (read-only).
 * @param {Array<{type: string, dx?: number, dy?: number}>} intents
 * @param {object} config
 * @returns {{ player: object, monster: object, outcome: string, events: object[] }}
 */
export function updatePlayer(state, intents, config) {
  const events = [];
  const rules = config.player;
  let monster = state.monster;
  let outcome = state.outcome;
  const player = {
    ...state.player,
    invulnSteps: Math.max(0, state.player.invulnSteps - 1),
    skillCooldown: Math.max(0, state.player.skillCooldown - 1),
  };
  const advance = () => {
    player.actionSteps += 1;
  };
  const become = (action) => {
    if (player.action !== action) {
      player.action = action;
      player.actionSteps = 0;
    } else {
      advance();
    }
  };

  switch (player.action) {
    case PLAYER_ACTION.DEATH:
      advance();
      break;
    case PLAYER_ACTION.HIT:
      advance();
      if (player.actionSteps >= rules.hitStunSteps) become(PLAYER_ACTION.IDLE);
      break;
    case PLAYER_ACTION.ATTACK: {
      advance();
      const { windupSteps, activeSteps, recoverySteps, reach, width, damage } = rules.attack;
      if (player.actionSteps === windupSteps) {
        const rect = playerAttackRect(player, { attackReach: reach, attackWidth: width });
        const result = hitMonsterIf(monster, config, rectOverlapsBody(rect, monster, monsterType(config, monster).halfSize), damage, "attack", events);
        monster = result.monster;
        if (result.defeated) outcome = OUTCOME.VICTORY;
      }
      if (player.actionSteps >= windupSteps + activeSteps + recoverySteps) become(PLAYER_ACTION.IDLE);
      break;
    }
    case PLAYER_ACTION.SKILL: {
      advance();
      const { windupSteps, activeSteps, recoverySteps, radius, damage } = rules.skill;
      if (player.actionSteps === windupSteps) {
        events.push({ type: SLICE_EVENT.SKILL_EFFECT, x: player.x, y: player.y, radius });
        const circle = { x: player.x, y: player.y, radius };
        const inside = isBodyInTelegraph(monster, monsterType(config, monster).halfSize, circle);
        const result = hitMonsterIf(monster, config, inside, damage, "skill", events);
        monster = result.monster;
        if (result.defeated) outcome = OUTCOME.VICTORY;
      }
      if (player.actionSteps >= windupSteps + activeSteps + recoverySteps) become(PLAYER_ACTION.IDLE);
      break;
    }
    default: {
      const wantsAttack = intents.some((i) => i.type === "attack");
      const wantsSkill = intents.some((i) => i.type === "skill");
      const move = intents.find((i) => i.type === "move");
      if (wantsAttack) {
        become(PLAYER_ACTION.ATTACK);
        events.push({ type: SLICE_EVENT.ATTACK_STARTED, actor: "player", facing: player.facing });
      } else if (wantsSkill && player.skillCooldown === 0) {
        become(PLAYER_ACTION.SKILL);
        player.skillCooldown = rules.skill.cooldownSteps;
        events.push({ type: SLICE_EVENT.SKILL_STARTED, actor: "player", x: player.x, y: player.y });
      } else if (move && (move.dx !== 0 || move.dy !== 0)) {
        const next = moveBody(player, move, {
          speed: rules.speed,
          stepSeconds: STEP_SECONDS,
          halfSize: rules.halfSize,
          area: sceneArea(config, state.sceneId),
        });
        player.x = next.x;
        player.y = next.y;
        player.facing = facingFor(move.dx, move.dy, player.facing);
        become(PLAYER_ACTION.WALK);
      } else {
        become(PLAYER_ACTION.IDLE);
      }
    }
  }
  return { player, monster, outcome, events };
}

/**
 * Advance the monster one step against the (already updated) player.
 * @param {object} state Slice state whose player was updated this step.
 * @param {object} config
 * @returns {{ player: object, monster: object, outcome: string, events: object[] }}
 */
export function updateMonster(state, config) {
  const events = [];
  const type = monsterType(config, state.monster);
  let player = state.player;
  let outcome = state.outcome;
  const monster = { ...state.monster, invulnSteps: Math.max(0, state.monster.invulnSteps - 1) };
  const playerAlive = player.action !== PLAYER_ACTION.DEATH;
  const toPlayerX = player.x - monster.x;
  const toPlayerY = player.y - monster.y;
  const distance = Math.hypot(toPlayerX, toPlayerY);
  const setAi = (ai) => {
    if (monster.ai !== ai) {
      events.push({ type: SLICE_EVENT.MONSTER_AI_CHANGED, from: monster.ai, to: ai });
      monster.ai = ai;
      monster.aiSteps = 0;
    } else {
      monster.aiSteps += 1;
    }
  };

  switch (monster.ai) {
    case MONSTER_AI.DEAD:
      monster.aiSteps += 1;
      break;
    case MONSTER_AI.IDLE:
      setAi(playerAlive && distance <= type.aggroRadius ? MONSTER_AI.CHASE : MONSTER_AI.IDLE);
      break;
    case MONSTER_AI.CHASE:
      if (!playerAlive) {
        setAi(MONSTER_AI.IDLE);
      } else if (distance <= type.attackRange) {
        setAi(MONSTER_AI.WINDUP);
        const unit = distance > 0 ? [toPlayerX / distance, toPlayerY / distance] : [monster.facing === "west" ? -1 : 1, 0];
        monster.telegraph = {
          x: monster.x + unit[0] * type.strikeOffset,
          y: monster.y + unit[1] * type.strikeOffset,
          radius: type.strikeRadius,
        };
      } else {
        const next = moveBody(monster, { dx: toPlayerX / distance, dy: toPlayerY / distance }, {
          speed: type.speed,
          stepSeconds: STEP_SECONDS,
          halfSize: type.halfSize,
          area: sceneArea(config, state.sceneId),
        });
        monster.x = next.x;
        monster.y = next.y;
        setAi(MONSTER_AI.CHASE);
      }
      if (toPlayerX !== 0) monster.facing = toPlayerX > 0 ? "east" : "west";
      break;
    case MONSTER_AI.WINDUP:
      setAi(monster.aiSteps + 1 >= type.windupSteps ? MONSTER_AI.STRIKE : MONSTER_AI.WINDUP);
      if (monster.ai === MONSTER_AI.STRIKE && monster.aiSteps === 0) {
        events.push({ type: SLICE_EVENT.ATTACK_STARTED, actor: "monster", x: monster.telegraph.x, y: monster.telegraph.y });
        const struck = playerAlive && player.invulnSteps === 0 && isBodyInTelegraph(player, config.player.halfSize, monster.telegraph);
        if (struck) {
          const result = hitPlayer(player, type.damage, config, events);
          player = result.player;
          if (result.defeated) outcome = OUTCOME.DEFEAT;
        } else {
          events.push({ type: SLICE_EVENT.ATTACK_MISSED, actor: "monster" });
        }
      }
      break;
    case MONSTER_AI.STRIKE:
      if (monster.aiSteps + 1 >= type.strikeSteps) {
        monster.telegraph = null;
        setAi(MONSTER_AI.RECOVER);
      } else {
        setAi(MONSTER_AI.STRIKE);
      }
      break;
    case MONSTER_AI.RECOVER:
      setAi(monster.aiSteps + 1 >= type.recoverSteps ? MONSTER_AI.CHASE : MONSTER_AI.RECOVER);
      break;
    case MONSTER_AI.HURT:
      setAi(monster.aiSteps + 1 >= type.hurtSteps ? MONSTER_AI.CHASE : MONSTER_AI.HURT);
      break;
    default:
      throw new Error(`Unknown monster AI state: ${monster.ai}`);
  }
  return { player, monster, outcome, events };
}

function hitMonsterIf(monster, config, overlaps, damage, source, events) {
  const alive = monster.ai !== MONSTER_AI.DEAD;
  if (!overlaps || !alive || monster.invulnSteps > 0) {
    events.push({ type: SLICE_EVENT.ATTACK_MISSED, actor: "player", source });
    return { monster, defeated: false };
  }
  const type = monsterType(config, monster);
  const hp = Math.max(0, monster.hp - damage);
  const hit = { ...monster, hp, invulnSteps: type.invulnSteps, telegraph: null, aiSteps: 0 };
  events.push({ type: SLICE_EVENT.ATTACK_HIT, actor: "player", target: "monster", source, damage, x: monster.x, y: monster.y, hp });
  if (hp === 0) {
    hit.ai = MONSTER_AI.DEAD;
    events.push({ type: SLICE_EVENT.ACTOR_DEFEATED, actor: "monster" });
    return { monster: hit, defeated: true };
  }
  hit.ai = MONSTER_AI.HURT;
  events.push({ type: SLICE_EVENT.ACTOR_HIT, actor: "monster", hp });
  return { monster: hit, defeated: false };
}

function hitPlayer(player, damage, config, events) {
  const hp = Math.max(0, player.hp - damage);
  const hit = { ...player, hp, invulnSteps: config.player.invulnSteps, actionSteps: 0 };
  events.push({ type: SLICE_EVENT.ATTACK_HIT, actor: "monster", target: "player", damage, x: player.x, y: player.y, hp });
  if (hp === 0) {
    hit.action = PLAYER_ACTION.DEATH;
    events.push({ type: SLICE_EVENT.ACTOR_DEFEATED, actor: "player" });
    return { player: hit, defeated: true };
  }
  hit.action = PLAYER_ACTION.HIT;
  events.push({ type: SLICE_EVENT.ACTOR_HIT, actor: "player", hp });
  return { player: hit, defeated: false };
}

function rectOverlapsBody(rect, body, halfSize) {
  return rect.x < body.x + halfSize && rect.x + rect.w > body.x - halfSize
    && rect.y < body.y + halfSize && rect.y + rect.h > body.y - halfSize;
}
