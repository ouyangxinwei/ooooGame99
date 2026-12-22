/**
 * @module data/ch01-encounters
 * Responsibility: chapter 1 encounters and enemy types (0036): where an encounter starts, which enemy it
 *   places and that enemy's behaviour numbers. Pure data (standard 6.1).
 * Owns state: none (static content; frozen by app/ at startup).
 * Public API: ENEMY_TYPES, ENCOUNTERS
 * Depends on: none
 *
 * Every number is a greybox placeholder awaiting play-testing (0036 decision 7, COMBAT-DEV-08). Step
 * counts are fixed logic steps (60 per second). Distances are logical units, measured centre to centre.
 */

/**
 * Enemy types. behaviour names a function of rules/enemy-behaviours (0131). melee (0036 decision 1): idle -> approach -> windup (stands still, the attack
 * area is fixed and shown) -> strike (the hit is judged on its first step only) -> recovery (the opening
 * for a counter-attack) -> approach again; defeated when hp reaches 0.
 * - halfSize: half the side of the square body.
 * - attackStartDistance: the windup starts once the player's centre is this close (and cooldown is over).
 * - telegraphOffset / telegraphRadius: the attack area is a circle whose centre lies telegraphOffset in
 *   front of the enemy, towards where the player stood when the windup started.
 * - cooldownSteps: after a recovery, steps before the next windup may start (it may approach meanwhile).
 * - invulnSteps: after being hit, steps during which further hits do nothing.
 */
export const ENEMY_TYPES = [
  {
    id: "CH01-ENEMY-MELEE",
    // Player-facing name approved in 0090 section 3.5 (synced by 0091); the id and every number below
    // stay as 0036 set them.
    name: "林间袭击者",
    // Picture in data/assets.
    sprite: "enemy.forest-raider",
    behaviour: "melee",
    hp: 3,
    speed: 60,
    halfSize: 10,
    attackStartDistance: 34,
    telegraphOffset: 22,
    telegraphRadius: 22,
    windupSteps: 40,
    strikeSteps: 8,
    recoverySteps: 45,
    cooldownSteps: 30,
    damage: 1,
    invulnSteps: 10,
  },
];

/**
 * Encounters. One encounter is one event of kind "encounter" (eventId): it starts when the player's
 * centre enters trigger, and completes when its enemy is defeated. trigger and the enemy's start position
 * lie in a reserved space of the area (0035 decision 3), with no checkpoint in the trigger.
 */
export const ENCOUNTERS = [
  {
    id: "CH01-ENC-FOREST",
    areaId: "CH01-A03",
    eventId: "CH01-E004",
    // Inside CH01-A03-ENCOUNTER-SPACE (x 260..480, y 220..380); the main path crosses it at y 300.
    trigger: { x: 280, y: 220, w: 200, h: 160 },
    // Standing in the open clearing, in sight from the forest entrance.
    enemy: { typeId: "CH01-ENEMY-MELEE", x: 440, y: 300, facing: "west" },
  },
];
