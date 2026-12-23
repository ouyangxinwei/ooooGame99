/**
 * @module data/ch03-walks
 * Responsibility: chapter 3's checkpoints, and the routes and plans the autopilot walks (forms: data/checkpoints and
 *   data/autopilot-routes).
 * Owns state: none (static content).
 * Public API: CH03_WALKS
 * Depends on: none
 *
 * As in data/ch02-walks every walk to another area ends with untilExit, never with a stage.
 */
const route = (id, areaId, targetMarkerId, targetLabel, points) => ({ id, areaId, targetMarkerId, targetLabel, waypoints: points.map(([x, y]) => ({ x, y, tolerance: 4 })) });
const walk = (routeId, more = {}) => ({ kind: "walk", routeId, ...more });
const act = (targetId, eventId) => ({ kind: "interact", targetId, eventId });
const checkpoint = (number, name, areaId, [x, y], facing, planId, more = {}) => ({ id: `CH03-CP${number}`, name, chapterId: "CH03", areaId, position: { x, y }, facing, planId, planStepIndex: 0, ...more, saveable: true });

export const CH03_WALKS = {
  checkpoints: [
    // Reached by going on from chapter 2, never by walking.
    checkpoint("01", "输水主廊", "CH03-A01", [60, 280], "east", "CH03-A01-PLAN"),
  ],
  routes: [
    route("CH03-A01-R01", "CH03-A01", "CH03-A01-BRANCH", "封死的支路", [[60, 280], [312, 280], [312, 110]]),
    route("CH03-A01-R02", "CH03-A01", "CH03-A01-EXIT-EAST", "分流维护站", [[312, 280], [570, 280]]),
    route("CH03-A01-R03", "CH03-A01", "CH03-A01-EXIT-EAST", "分流维护站", [[860, 280], [940, 280]]),
  ],
  plans: [
    {
      id: "CH03-A01-PLAN",
      areaId: "CH03-A01",
      steps: [walk("CH03-A01-R01"), act("CH03-A01-BRANCH", "CH03-E002"), walk("CH03-A01-R02"), { kind: "combat", encounterId: "CH03-ENC-GALLERY", eventId: "CH03-E003" }, walk("CH03-A01-R03")],
    },
  ],
};
