/**
 * @module data/trial-enemies
 * Responsibility: the place where fights with two and three enemies are tried (0143), and the skills (0152): ?trial=enemies.
 * Owns state: none (static content).
 * Public API: TRIAL_ENEMIES
 * Depends on: none
 *
 * Several enemies at once are used in the game from chapter 2 on (combat design section 3.1). A place like
 * this has a content of its own; app/game-data puts it where the chapter's stands (data/trial).
 */
const AREA_ID = "TRIAL-ENEMIES";

export const TRIAL_ENEMIES = {
  config: {
    startCheckpointId: "TRIAL-ENEMIES-CP01",
    startObjectiveId: "TRIAL-ENEMIES-OBJ-FIGHT",
    // Enough to try every skill and upgrade (0152).
    startBuild: { weaponId: "weapon.basic", equipment: {}, level: 7, exp: 155, weaponLevels: {}, learnedSkills: [], carriedSkillId: null },
  },
  startItems: { "weapon.gauging-pole": 1, "item.herb-pouch": 3, "item.coin": 50, "item.raider-bark": 6 },
  areas: [
    {
      id: AREA_ID,
      order: "试玩",
      name: "试玩：多个敌人",
      width: 960,
      height: 540,
      decor: [
        { kind: "trail", x: 0, y: 258, w: 960, h: 24, label: "" },
        { kind: "yard", x: 180, y: 130, w: 280, h: 280, label: "两个敌人" },
        { kind: "yard", x: 600, y: 110, w: 320, h: 320, label: "三个敌人" },
      ],
      obstacles: [
        { id: "rock-01", kind: "rock", x: 290, y: 180, w: 36, h: 24 },
        { id: "rock-02", kind: "rock", x: 720, y: 350, w: 40, h: 26 },
        { id: "tree-01", kind: "tree", x: 40, y: 90, w: 40, h: 40 },
        { id: "tree-02", kind: "tree", x: 510, y: 420, w: 40, h: 40 },
      ],
      reservedSpaces: [
        { id: "TRIAL-ENEMIES-SPACE-02", x: 180, y: 210, w: 280, h: 200 },
        { id: "TRIAL-ENEMIES-SPACE-03", x: 600, y: 110, w: 320, h: 230 },
      ],
      markers: [{ id: "TRIAL-ENEMIES-END", kind: "clue", x: 940, y: 270, label: "" }],
      exits: [],
    },
  ],
  checkpoints: [
    { id: "TRIAL-ENEMIES-CP01", name: "试玩起点", chapterId: "CH01", areaId: AREA_ID, position: { x: 60, y: 270 }, facing: "east", planId: "TRIAL-ENEMIES-PLAN", planStepIndex: 0, saveable: true },
    { id: "TRIAL-ENEMIES-CP02", name: "两场之间", chapterId: "CH01", areaId: AREA_ID, position: { x: 526, y: 270 }, facing: "east", planId: "TRIAL-ENEMIES-PLAN", planStepIndex: 2, trigger: { x: 520, y: 200, w: 12, h: 140 }, requiresFlags: ["trial_enemies_two_done"], saveable: true },
  ],
  autopilotRoutes: [
    { id: "TRIAL-ENEMIES-R01", areaId: AREA_ID, targetLabel: "两个敌人", targetMarkerId: "TRIAL-ENEMIES-END", waypoints: [{ x: 120, y: 270, tolerance: 4 }, { x: 200, y: 270, tolerance: 4 }] },
    { id: "TRIAL-ENEMIES-R02", areaId: AREA_ID, targetLabel: "三个敌人", targetMarkerId: "TRIAL-ENEMIES-END", waypoints: [{ x: 480, y: 270, tolerance: 4 }, { x: 560, y: 270, tolerance: 4 }, { x: 620, y: 270, tolerance: 4 }] },
    { id: "TRIAL-ENEMIES-R03", areaId: AREA_ID, targetLabel: "试玩场地的尽头", targetMarkerId: "TRIAL-ENEMIES-END", waypoints: [{ x: 930, y: 270, tolerance: 6 }] },
  ],
  autopilotPlans: [
    {
      id: "TRIAL-ENEMIES-PLAN",
      areaId: AREA_ID,
      steps: [
        { kind: "walk", routeId: "TRIAL-ENEMIES-R01" },
        { kind: "combat", encounterId: "TRIAL-ENEMIES-ENC-02", eventId: "TRIAL-ENEMIES-E02" },
        { kind: "walk", routeId: "TRIAL-ENEMIES-R02" },
        { kind: "combat", encounterId: "TRIAL-ENEMIES-ENC-03", eventId: "TRIAL-ENEMIES-E03" },
        { kind: "walk", routeId: "TRIAL-ENEMIES-R03" },
      ],
    },
  ],
  flags: [
    { id: "trial_enemies_two_done", label: "两个敌人已打败" },
    { id: "trial_enemies_three_done", label: "三个敌人已打败" },
  ],
  objectives: [
    { id: "TRIAL-ENEMIES-OBJ-FIGHT", label: "试玩：先打败两个敌人，再打败三个" },
    { id: "TRIAL-ENEMIES-OBJ-DONE", label: "试玩完成。重新开始可以再打一次。" },
  ],
  stages: [{ id: "trial_enemies", areaId: AREA_ID }],
  events: [
    { id: "TRIAL-ENEMIES-E02", kind: "encounter", areaId: AREA_ID, encounterId: "TRIAL-ENEMIES-ENC-02", onComplete: { setFlags: ["trial_enemies_two_done"] } },
    { id: "TRIAL-ENEMIES-E03", kind: "encounter", areaId: AREA_ID, encounterId: "TRIAL-ENEMIES-ENC-03", onComplete: { setFlags: ["trial_enemies_three_done"], objectiveId: "TRIAL-ENEMIES-OBJ-DONE" } },
  ],
  encounters: [
    {
      id: "TRIAL-ENEMIES-ENC-02",
      areaId: AREA_ID,
      eventId: "TRIAL-ENEMIES-E02",
      trigger: { x: 190, y: 210, w: 270, h: 200 },
      enemies: [
        { typeId: "CH01-ENEMY-MELEE", x: 390, y: 240, facing: "west" },
        { typeId: "CH01-ENEMY-MELEE", x: 390, y: 330, facing: "west" },
      ],
      startHint: "两个敌人会轮流出手。躲开出手的那个，再反击。",
    },
    {
      id: "TRIAL-ENEMIES-ENC-03",
      areaId: AREA_ID,
      eventId: "TRIAL-ENEMIES-E03",
      trigger: { x: 610, y: 110, w: 310, h: 230 },
      enemies: [
        { typeId: "CH01-ENEMY-MELEE", x: 800, y: 170, facing: "west" },
        { typeId: "CH01-ENEMY-MELEE", x: 850, y: 270, facing: "west" },
        { typeId: "CH01-ENEMY-MELEE", x: 800, y: 325, facing: "west" },
      ],
      startHint: "这次有三个。",
    },
  ],
};
