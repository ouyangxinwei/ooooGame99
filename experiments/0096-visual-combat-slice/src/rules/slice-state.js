/**
 * @module rules/slice-state
 * Responsibility: the 0096 slice's rule state: creation for a scene (the only source of a fresh state),
 *   shared constants and read-only queries.
 * Owns state: none (pure functions; app/ holds the current state).
 * Public API: PLAYER_ACTION, MONSTER_AI, OUTCOME, SLICE_EVENT, createSliceState(config, sceneId),
 *   sceneArea(config, sceneId), monsterType(config, monster)
 * Depends on: none
 *
 * State shape (EXPERIMENTAL, never saved, unrelated to the formal GameState/save schema):
 * { sceneId, step, outcome, pendingSceneChange: null|{ toSceneId },
 *   player: { x, y, facing, hp, maxHp, action, actionSteps, skillCooldown, invulnSteps },
 *   monster: { typeId, x, y, facing, hp, maxHp, ai, aiSteps, invulnSteps, telegraph: null|{x,y,radius} } }
 * x/y is the feet position (the sprite anchor), in world pixels.
 */

export const PLAYER_ACTION = Object.freeze({
  IDLE: "idle",
  WALK: "walk",
  ATTACK: "attack",
  SKILL: "skill",
  HIT: "hit",
  DEATH: "death",
});

export const MONSTER_AI = Object.freeze({
  IDLE: "idle",
  CHASE: "chase",
  WINDUP: "windup",
  STRIKE: "strike",
  RECOVER: "recover",
  HURT: "hurt",
  DEAD: "dead",
});

export const OUTCOME = Object.freeze({ FIGHTING: "fighting", VICTORY: "victory", DEFEAT: "defeat" });

/** Semantic events for presentation and logs (interface §7). They never feed back into rules. */
export const SLICE_EVENT = Object.freeze({
  ATTACK_STARTED: "attack-started",
  ATTACK_HIT: "attack-hit",
  ATTACK_MISSED: "attack-missed",
  SKILL_STARTED: "skill-started",
  SKILL_EFFECT: "skill-effect",
  ACTOR_HIT: "actor-hit",
  ACTOR_DEFEATED: "actor-defeated",
  MONSTER_AI_CHANGED: "monster-ai-changed",
  SCENE_CHANGE_REQUESTED: "scene-change-requested",
});

/**
 * Fresh state for a scene: full health, spawn positions, monster idle. Used for start, restart and
 * every scene entry, so nothing carries over between scenes.
 * @param {object} config Frozen SLICE_CONFIG.
 * @param {string} sceneId
 * @returns {object}
 * @throws {Error} For an unknown scene or monster type.
 */
export function createSliceState(config, sceneId) {
  const scene = config.scenes[sceneId];
  if (!scene) {
    throw new Error(`Unknown slice scene: ${sceneId}`);
  }
  const type = config.monsterTypes[scene.monster.typeId];
  if (!type) {
    throw new Error(`Unknown monster type: ${scene.monster.typeId}`);
  }
  return {
    sceneId,
    step: 0,
    outcome: OUTCOME.FIGHTING,
    pendingSceneChange: null,
    player: {
      x: scene.playerSpawn.x,
      y: scene.playerSpawn.y,
      facing: scene.playerSpawn.facing,
      hp: config.player.maxHp,
      maxHp: config.player.maxHp,
      action: PLAYER_ACTION.IDLE,
      actionSteps: 0,
      skillCooldown: 0,
      invulnSteps: 0,
    },
    monster: {
      typeId: scene.monster.typeId,
      x: scene.monster.x,
      y: scene.monster.y,
      facing: scene.monster.facing,
      hp: type.maxHp,
      maxHp: type.maxHp,
      ai: MONSTER_AI.IDLE,
      aiSteps: 0,
      invulnSteps: 0,
      telegraph: null,
    },
  };
}

/**
 * The collision area of a scene in the shape game/rules/movement expects.
 * @returns {{ width: number, height: number, obstacles: object[] }}
 */
export function sceneArea(config, sceneId) {
  return { width: config.world.width, height: config.world.height, obstacles: config.scenes[sceneId].obstacles };
}

/** @returns {object} The monster's type parameters. */
export function monsterType(config, monster) {
  return config.monsterTypes[monster.typeId];
}
