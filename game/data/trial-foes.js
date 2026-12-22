/**
 * @module data/trial-foes
 * Responsibility: the place where the kinds of enemies from chapter 2 on are tried (0183): ?trial=foes. Five rooms: each
 *   kind alone, then two of them beside a raider.
 * Owns state: none (static content).
 * Public API: TRIAL_FOES
 * Depends on: data/enemy-kinds
 */
import { ENEMY_KINDS } from "./enemy-kinds.js";

const THROWER = "ENEMY-STONE-THROWER";
const CHARGER = "ENEMY-HORNED-CHARGER";
const WARDEN = "ENEMY-SHIELD-WARDEN";
const RAIDER = "CH01-ENEMY-MELEE";
const PLACE = { x: 420, y: 120, w: 440, h: 300 };
const LOW_WALL = { id: "low-wall", kind: "rock", x: 372, y: 236, w: 30, h: 68 };

/** Every room in order; the way on opens when its fight is won. */
const ROOMS = [
  { key: "THROWER", name: "投石装置", enemies: [[THROWER, 720, 270]], obstacles: [LOW_WALL], hint: "地上出现圆圈就走开，趁它装石头时靠近。" },
  { key: "CHARGER", name: "奔角兽", enemies: [[CHARGER, 720, 270]], hint: "它低头刨地时，往旁边躲。" },
  { key: "WARDEN", name: "持盾守卫", enemies: [[WARDEN, 700, 270]], hint: "盾挡得住正面。它出手时不能转身，绕到侧面。" },
  { key: "THROWER-RAIDER", name: "投石装置和林间袭击者", enemies: [[THROWER, 780, 200], [RAIDER, 660, 320]], hint: "先看清是谁要出手。" },
  { key: "WARDEN-RAIDER", name: "持盾守卫和林间袭击者", enemies: [[WARDEN, 700, 220], [RAIDER, 720, 340]], hint: "先看清是谁要出手。" },
].map((room, index) => ({ ...room, index, areaId: `TRIAL-FOES-${room.key}`, stage: `foes_${index + 1}`, flag: `trial_foes_${index + 1}_done` }));
const nextOf = ({ index }) => ROOMS[index + 1];

export const TRIAL_FOES = {
  config: { startCheckpointId: "TRIAL-FOES-CP1", startObjectiveId: "TRIAL-FOES-OBJ-1" },
  enemyTypes: ENEMY_KINDS,
  areas: ROOMS.map((room) => ({
    id: room.areaId,
    order: "试玩",
    name: `试玩敌人：${room.name}`,
    width: 960,
    height: 540,
    decor: [
      { kind: "trail", x: 0, y: 258, w: 960, h: 24, label: "" },
      { kind: "yard", ...PLACE, label: room.name },
    ],
    obstacles: [
      { id: "tree-01", kind: "tree", x: 120, y: 90, w: 40, h: 40 },
      { id: "tree-02", kind: "tree", x: 220, y: 420, w: 40, h: 40 },
      ...(room.obstacles ?? []),
    ],
    reservedSpaces: [{ id: `${room.areaId}-SPACE`, ...PLACE }],
    markers: [{ id: `${room.areaId}-EXIT`, kind: nextOf(room) ? "exit" : "clue", x: 940, y: 270, label: nextOf(room) ? "下一间" : "" }],
    exits: nextOf(room) ? [{
      id: `${room.areaId}-EXIT`,
      markerId: `${room.areaId}-EXIT`,
      trigger: { x: 928, y: 240, w: 32, h: 60 },
      requiresFlags: [room.flag],
      onReach: { stage: nextOf(room).stage, objectiveId: `TRIAL-FOES-OBJ-${room.index + 2}`, transition: { areaId: nextOf(room).areaId, position: { x: 30, y: 270 }, facing: "east" } },
    }] : [],
  })),
  checkpoints: ROOMS.map((room) => ({
    id: `TRIAL-FOES-CP${room.index + 1}`,
    name: room.name,
    chapterId: "CH01",
    areaId: room.areaId,
    position: { x: 70, y: 270 },
    facing: "east",
    planId: `TRIAL-FOES-PLAN-${room.index + 1}`,
    planStepIndex: 0,
    ...(room.index > 0 ? { trigger: { x: 64, y: 200, w: 12, h: 140 } } : {}),
    saveable: true,
  })),
  autopilotRoutes: ROOMS.flatMap((room) => [
    { id: `TRIAL-FOES-R${room.index + 1}A`, areaId: room.areaId, targetLabel: room.name, targetMarkerId: `${room.areaId}-EXIT`, waypoints: [{ x: 60, y: 270, tolerance: 4 }, { x: 90, y: 270, tolerance: 4 }, { x: 340, y: 330, tolerance: 4 }, { x: 410, y: 330, tolerance: 4 }] },
    { id: `TRIAL-FOES-R${room.index + 1}B`, areaId: room.areaId, targetLabel: nextOf(room) ? "下一间" : "试玩场地的尽头", targetMarkerId: `${room.areaId}-EXIT`, waypoints: [{ x: 880, y: 270, tolerance: 6 }, { x: 936, y: 270, tolerance: 6 }] },
  ]),
  autopilotPlans: ROOMS.map((room) => ({
    id: `TRIAL-FOES-PLAN-${room.index + 1}`,
    areaId: room.areaId,
    ...(nextOf(room) ? { next: `TRIAL-FOES-PLAN-${room.index + 2}` } : {}),
    steps: [
      { kind: "walk", routeId: `TRIAL-FOES-R${room.index + 1}A` },
      { kind: "combat", encounterId: `TRIAL-FOES-ENC-${room.index + 1}`, eventId: `TRIAL-FOES-E${room.index + 1}` },
      { kind: "walk", routeId: `TRIAL-FOES-R${room.index + 1}B`, ...(nextOf(room) ? { untilStage: nextOf(room).stage } : {}) },
    ],
  })),
  flags: ROOMS.map((room) => ({ id: room.flag, label: `已打败：${room.name}` })),
  objectives: [
    ...ROOMS.map((room) => ({ id: `TRIAL-FOES-OBJ-${room.index + 1}`, label: `试玩：打败${room.name}` })),
    { id: "TRIAL-FOES-OBJ-ON", label: "打败了。往东去下一间" },
    { id: "TRIAL-FOES-OBJ-DONE", label: "试玩完成。重新开始可以再打一次。" },
  ],
  stages: ROOMS.map((room) => ({ id: room.stage, areaId: room.areaId })),
  events: ROOMS.map((room) => ({
    id: `TRIAL-FOES-E${room.index + 1}`,
    kind: "encounter",
    areaId: room.areaId,
    encounterId: `TRIAL-FOES-ENC-${room.index + 1}`,
    onComplete: { setFlags: [room.flag], objectiveId: nextOf(room) ? "TRIAL-FOES-OBJ-ON" : "TRIAL-FOES-OBJ-DONE" },
  })),
  encounters: ROOMS.map((room) => ({
    id: `TRIAL-FOES-ENC-${room.index + 1}`,
    areaId: room.areaId,
    eventId: `TRIAL-FOES-E${room.index + 1}`,
    trigger: PLACE,
    enemies: room.enemies.map(([typeId, x, y]) => ({ typeId, x, y, facing: "west" })),
    startHint: room.hint,
  })),
};
