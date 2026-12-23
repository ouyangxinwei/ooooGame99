/**
 * @module data/ch04-walks
 * Responsibility: chapter 4's checkpoints, and the routes and plans the autopilot walks (forms: data/checkpoints and
 *   data/autopilot-routes).
 * Owns state: none (static content).
 * Public API: CH04_WALKS
 * Depends on: none
 *
 * As in data/ch02-walks every walk to another area ends with untilExit, never with a stage.
 */
const route = (id, areaId, targetMarkerId, targetLabel, points) => ({ id, areaId, targetMarkerId, targetLabel, waypoints: points.map(([x, y]) => ({ x, y, tolerance: 4 })) });
const walk = (routeId, more = {}) => ({ kind: "walk", routeId, ...more });
const act = (targetId, eventId) => ({ kind: "interact", targetId, eventId });
/** Only on the full route: a walk to something optional, and looking at it. */
const detour = (routeId, targetId, eventId) => [walk(routeId, { detour: true }), { ...act(targetId, eventId), detour: true }];
const checkpoint = (number, name, areaId, [x, y], facing, planId, more = {}) => ({ id: `CH04-CP${number}`, name, chapterId: "CH04", areaId, position: { x, y }, facing, planId, planStepIndex: 0, ...more, saveable: true });

export const CH04_WALKS = {
  checkpoints: [
    // Reached by going on from chapter 3, never by walking.
    checkpoint("01", "中央核心外围", "CH04-A01", [60, 300], "east", "CH04-A01-PLAN"),
    checkpoint("02", "修复团体营地", "CH04-A02", [50, 300], "east", "CH04-A02-PLAN", { trigger: { x: 44, y: 60, w: 12, h: 420 } }),
  ],
  routes: [
    route("CH04-A01-R01", "CH04-A01", "CH04-A01-WALL", "刻满记号的石壁", [[60, 300], [350, 300]]),
    route("CH04-A01-R02", "CH04-A01", "CH04-A01-WALL", "刻满记号的石壁", [[300, 300], [250, 172]]),
    route("CH04-A01-R03", "CH04-A01", "CH04-A01-EXIT-EAST", "修复团体营地", [[300, 300], [946, 300]]),
    route("CH04-A02-R01", "CH04-A02", "CH04-A02-WAITING", "等水的人", [[50, 300], [516, 280]]),
    route("CH04-A02-X01", "CH04-A02", "CH04-A02-REPAIRER", "修复团体的人", [[680, 280]]),
    route("CH04-A02-X02", "CH04-A02", "CH04-A02-MERCHANT", "换货的人", [[516, 300], [330, 366]]),
    route("CH04-A02-X03", "CH04-A02", "CH04-A02-LETTER", "伊芙的信", [[396, 382]]),
    route("CH04-A02-R02", "CH04-A02", "CH04-A02-EXIT-EAST", "外围维护区", [[600, 300], [894, 300]]),
  ],
  plans: [
    {
      id: "CH04-A01-PLAN",
      areaId: "CH04-A01",
      next: "CH04-A02-PLAN",
      steps: [walk("CH04-A01-R01"), { kind: "combat", encounterId: "CH04-ENC-OUTSKIRTS", eventId: "CH04-E002" }, walk("CH04-A01-R02"), act("CH04-A01-WALL", "CH04-E003"), walk("CH04-A01-R03", { untilExit: "CH04-A01-EXIT-EAST" })],
    },
    {
      id: "CH04-A02-PLAN",
      areaId: "CH04-A02",
      steps: [
        walk("CH04-A02-R01"), act("CH04-A02-WAITING", "CH04-E004"),
        ...detour("CH04-A02-X01", "CH04-A02-REPAIRER", "CH04-E028"),
        ...detour("CH04-A02-X02", "CH04-A02-MERCHANT", "CH04-E027"),
        ...detour("CH04-A02-X03", "CH04-A02-LETTER", "CH04-E026"),
        // The next area is still to come: the demo ends at the open door.
        walk("CH04-A02-R02"),
      ],
    },
  ],
};
