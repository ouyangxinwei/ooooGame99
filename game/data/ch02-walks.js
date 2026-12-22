/**
 * @module data/ch02-walks
 * Responsibility: chapter 2's checkpoints, and the routes and plans the autopilot walks (forms: data/checkpoints and
 *   data/autopilot-routes).
 * Owns state: none (static content).
 * Public API: CH02_WALKS
 * Depends on: none
 *
 * Every walk to another area ends with untilExit, never with a stage: a save made after walking back is played on
 * through areas whose stage has long passed.
 */
const route = (id, areaId, targetMarkerId, targetLabel, points) => ({ id, areaId, targetMarkerId, targetLabel, waypoints: points.map(([x, y]) => ({ x, y, tolerance: 4 })) });
const walk = (routeId, more = {}) => ({ kind: "walk", routeId, ...more });
const checkpoint = (number, name, areaId, [x, y], facing, planId, more = {}) => ({ id: `CH02-CP${number}`, name, chapterId: "CH02", areaId, position: { x, y }, facing, planId, planStepIndex: 0, ...more, saveable: true });

export const CH02_WALKS = {
  checkpoints: [
    // Reached by going on from chapter 1, never by walking.
    checkpoint("01", "商路起点", "CH02-A01", [60, 300], "east", "CH02-A01-PLAN"),
  ],
  routes: [
    route("CH02-A01-R01", "CH02-A01", "CH02-A01-EXIT-EAST", "驿站峡谷", [[60, 300], [316, 300], [316, 440], [508, 440], [508, 300], [920, 300]]),
  ],
  plans: [{ id: "CH02-A01-PLAN", areaId: "CH02-A01", steps: [walk("CH02-A01-R01")] }],
};
