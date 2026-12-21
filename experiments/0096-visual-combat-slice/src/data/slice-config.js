/**
 * @module data/slice-config
 * Responsibility: EXPERIMENTAL rule parameters and scene layouts of the 0096 slice (collision rects,
 *   spawns, exits, combat numbers). Pure data only.
 * Owns state: none.
 * Public API: SLICE_CONFIG
 * Depends on: none
 *
 * These numbers are prototype-only demo rules. They are NOT the formal chapter 1 combat balance, enemy
 * design or map; nothing here may be copied into game/data without a producer decision (0096 §3A).
 * Logical units are world pixels of a 480x270 scene; durations are fixed 1/60 s logic steps.
 * Background art must line up with the obstacle rects below (they are drawn into the placeholders).
 */

export const SLICE_CONFIG = {
  world: { width: 480, height: 270 },
  firstSceneId: "clearing",
  player: {
    halfSize: 6,
    speed: 90,
    maxHp: 5,
    attack: { windupSteps: 5, activeSteps: 4, recoverySteps: 10, reach: 24, width: 22, damage: 1 },
    skill: { windupSteps: 14, activeSteps: 6, recoverySteps: 16, radius: 46, damage: 2, cooldownSteps: 150 },
    hitStunSteps: 14,
    invulnSteps: 60,
  },
  monsterTypes: {
    monster001: {
      halfSize: 8,
      speed: 42,
      maxHp: 6,
      aggroRadius: 150,
      attackRange: 26,
      windupSteps: 34,
      strikeSteps: 6,
      recoverSteps: 46,
      strikeRadius: 20,
      strikeOffset: 14,
      damage: 1,
      hurtSteps: 16,
      invulnSteps: 18,
    },
  },
  scenes: {
    clearing: {
      playerSpawn: { x: 90, y: 160, facing: "east" },
      monster: { typeId: "monster001", x: 330, y: 140, facing: "west" },
      obstacles: [
        // North opening: x=[190,242); with halfSize=6, body centres pass at x=[196,236].
        { x: 0, y: 0, w: 190, h: 34 },
        { x: 242, y: 0, w: 238, h: 34 },
        { x: 0, y: 34, w: 26, h: 236 },
        // South opening: x=[190,252); with halfSize=6, body centres pass at x=[196,246].
        { x: 0, y: 252, w: 190, h: 18 },
        { x: 252, y: 252, w: 228, h: 18 },
        { x: 462, y: 34, w: 18, h: 96 },
        { x: 462, y: 176, w: 18, h: 76 },
        { x: 168, y: 70, w: 34, h: 26 },
        { x: 236, y: 196, w: 40, h: 22 },
        { x: 380, y: 60, w: 30, h: 24 },
      ],
      exits: [
        { id: "north-main", rect: { x: 196, y: 6, w: 40, h: 14 }, toSceneId: "ruins" },
        { id: "south-main", rect: { x: 196, y: 252, w: 50, h: 12 }, toSceneId: "ruins" },
        { id: "east-legacy", rect: { x: 466, y: 130, w: 14, h: 46 }, toSceneId: "ruins" },
      ],
    },
    ruins: {
      playerSpawn: { x: 40, y: 150, facing: "east" },
      monster: { typeId: "monster001", x: 300, y: 150, facing: "west" },
      obstacles: [
        { x: 0, y: 0, w: 480, h: 40 },
        { x: 0, y: 40, w: 18, h: 86 },
        { x: 0, y: 172, w: 18, h: 98 },
        { x: 0, y: 248, w: 480, h: 22 },
        { x: 456, y: 40, w: 24, h: 208 },
        { x: 120, y: 80, w: 24, h: 24 },
        { x: 120, y: 190, w: 24, h: 24 },
        { x: 360, y: 80, w: 24, h: 24 },
        { x: 360, y: 190, w: 24, h: 24 },
      ],
      exits: [{ rect: { x: 0, y: 126, w: 12, h: 46 }, toSceneId: "clearing" }],
    },
  },
};
