/**
 * @module data/trial-boss
 * Responsibility: the place where a boss with two forms is tried (0147): ?trial=boss.
 * Owns state: none (static content).
 * Public API: TRIAL_BOSS
 * Depends on: none
 *
 * Bosses with several forms are used in the game from chapter 2 on (combat design section 5.2). This one borrows
 * the guardian's figure and attacks and is not the design of chapter 2's boss. Its numbers await play-testing.
 */
const AREA_ID = "TRIAL-BOSS";

export const TRIAL_BOSS = {
  config: {
    startCheckpointId: "TRIAL-BOSS-CP01",
    startObjectiveId: "TRIAL-BOSS-OBJ-FIGHT",
    // About what a player has after chapter 1.
    startBuild: { weaponId: "weapon.basic", equipment: {}, level: 3, exp: 25, weaponLevels: {}, learnedSkills: [], carriedSkillId: null },
  },
  startItems: { "weapon.gauging-pole": 1, "item.herb-pouch": 2, "item.raider-bark": 1 },
  areas: [
    {
      id: AREA_ID,
      order: "试玩",
      name: "试玩：多形态 Boss",
      width: 960,
      height: 540,
      decor: [
        { kind: "trail", x: 0, y: 258, w: 960, h: 24, label: "" },
        { kind: "yard", x: 300, y: 60, w: 480, h: 420, label: "" },
      ],
      obstacles: [
        { id: "tree-01", kind: "tree", x: 120, y: 110, w: 40, h: 40 },
        { id: "tree-02", kind: "tree", x: 200, y: 400, w: 40, h: 40 },
      ],
      reservedSpaces: [{ id: "TRIAL-BOSS-SPACE", x: 300, y: 60, w: 480, h: 420 }],
      markers: [{ id: "TRIAL-BOSS-END", kind: "clue", x: 940, y: 270, label: "" }],
      exits: [],
    },
  ],
  checkpoints: [
    { id: "TRIAL-BOSS-CP01", name: "试玩起点", chapterId: "CH01", areaId: AREA_ID, position: { x: 60, y: 270 }, facing: "east", planId: "TRIAL-BOSS-PLAN", planStepIndex: 0, saveable: true },
  ],
  autopilotRoutes: [
    { id: "TRIAL-BOSS-R01", areaId: AREA_ID, targetLabel: "Boss", targetMarkerId: "TRIAL-BOSS-END", waypoints: [{ x: 200, y: 270, tolerance: 4 }, { x: 330, y: 270, tolerance: 4 }] },
    { id: "TRIAL-BOSS-R02", areaId: AREA_ID, targetLabel: "试玩场地的尽头", targetMarkerId: "TRIAL-BOSS-END", waypoints: [{ x: 930, y: 270, tolerance: 6 }] },
  ],
  autopilotPlans: [
    {
      id: "TRIAL-BOSS-PLAN",
      areaId: AREA_ID,
      steps: [
        { kind: "walk", routeId: "TRIAL-BOSS-R01" },
        { kind: "combat", encounterId: "TRIAL-BOSS-ENC", eventId: "TRIAL-BOSS-E01" },
        { kind: "walk", routeId: "TRIAL-BOSS-R02" },
      ],
    },
  ],
  flags: [{ id: "trial_boss_done", label: "试玩 Boss 已打败" }],
  objectives: [
    { id: "TRIAL-BOSS-OBJ-FIGHT", label: "试玩：打败有两个形态的 Boss" },
    { id: "TRIAL-BOSS-OBJ-DONE", label: "试玩完成。重新开始可以再打一次。" },
  ],
  stages: [{ id: "trial_boss", areaId: AREA_ID }],
  events: [
    { id: "TRIAL-BOSS-E01", kind: "encounter", areaId: AREA_ID, encounterId: "TRIAL-BOSS-ENC", onComplete: { setFlags: ["trial_boss_done"], objectiveId: "TRIAL-BOSS-OBJ-DONE" } },
  ],
  enemyTypes: [
    {
      id: "TRIAL-BOSS-TYPE",
      name: "试玩 Boss",
      figure: "guardian",
      behaviour: "guardian",
      speed: 45,
      halfSize: 16,
      cooldownSteps: 30,
      damage: 1,
      invulnSteps: 10,
      hurtPhases: ["recovery"],
      hitRecoverySteps: 16,
      // How long the change to the next form takes (1 s).
      changeSteps: 60,
      forms: [
        { hp: 6, pattern: ["slam", "slam", "quake"] },
        // It opens with what is new.
        { hp: 6, pattern: ["sweep", "slam", "sweep", "quake"], // One line also on a phone: a second would cover the marks of the forms.
        hint: "小心身前的横扫，绕到身后或退远。" },
      ],
      attacks: {
        slam: { attackStartDistance: 44, telegraphOffset: 26, telegraphRadius: 26, windupSteps: 50, strikeSteps: 8, recoverySteps: 35 },
        quake: { attackStartDistance: 44, telegraphOffset: 0, telegraphRadius: 56, windupSteps: 70, strikeSteps: 8, recoverySteps: 80 },
        // Everything in front of it, nothing behind.
        sweep: { attackStartDistance: 44, telegraphOffset: 0, telegraphRadius: 72, telegraphHalf: true, windupSteps: 60, strikeSteps: 8, recoverySteps: 55 },
      },
    },
  ],
  encounters: [
    {
      id: "TRIAL-BOSS-ENC",
      areaId: AREA_ID,
      eventId: "TRIAL-BOSS-E01",
      trigger: { x: 320, y: 60, w: 440, h: 420 },
      enemies: [{ typeId: "TRIAL-BOSS-TYPE", x: 600, y: 270, facing: "west" }],
      bounds: { x: 330, y: 90, w: 420, h: 360 },
      startHint: "它有两个形态。等它砸空，再动手。",
      doneHint: "它不再动了。",
    },
  ],
};
