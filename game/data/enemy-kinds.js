/**
 * @module data/enemy-kinds
 * Responsibility: the kinds of common enemies from chapter 2 on (0183; combat design section 3.2): one to keep moving
 *   from, one to step aside from, one to walk round. Pure data.
 * Owns state: none (static content).
 * Public API: ENEMY_KINDS
 * Depends on: none
 *
 * All use the basic behaviour with fields of their own, described in rules/enemy-behaviours; the other numbers mean the
 * same as in data/ch01-encounters. Until there are pictures render/foe-figures draws them. Chapter 2 uses the
 * thrower (0188), chapter 3 the warden (0194) and the charger (0196), chapter 4 all of them (0203); every number awaits play-testing. autopilotDistance is where the demo run waits for the attack.
 */
export const ENEMY_KINDS = [
  {
    id: "ENEMY-STONE-THROWER",
    name: "投石装置",
    figure: "thrower",
    behaviour: "melee",
    hp: 3,
    speed: 45,
    halfSize: 10,
    aimsAtPlayer: true,
    waitsFar: true,
    keepAway: 90,
    backOffSteps: 0,
    attackStartDistance: 190,
    telegraphRadius: 24,
    windupSteps: 50,
    strikeSteps: 8,
    recoverySteps: 60,
    cooldownSteps: 60,
    damage: 1,
    invulnSteps: 10,
  },
  {
    id: "ENEMY-HORNED-CHARGER",
    name: "奔角兽",
    figure: "charger",
    behaviour: "melee",
    hp: 4,
    speed: 55,
    halfSize: 10,
    keepAway: 60,
    backOffSteps: 60,
    attackStartDistance: 140,
    laneLength: 160,
    laneWidth: 28,
    windupSteps: 55,
    strikeSteps: 12,
    recoverySteps: 60,
    cooldownSteps: 40,
    damage: 1,
    invulnSteps: 10,
    autopilotDistance: 100,
  },
  {
    id: "ENEMY-SHIELD-WARDEN",
    name: "持盾守卫",
    figure: "warden",
    behaviour: "melee",
    hp: 5,
    speed: 40,
    halfSize: 10,
    guardsFront: true,
    attackStartDistance: 34,
    telegraphOffset: 22,
    telegraphRadius: 22,
    windupSteps: 50,
    strikeSteps: 8,
    recoverySteps: 60,
    cooldownSteps: 30,
    damage: 1,
    invulnSteps: 10,
  },
];
