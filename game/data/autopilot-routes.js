/**
 * @module data/autopilot-routes
 * Responsibility: ordered waypoint routes the autopilot follows; no general pathfinding.
 * Owns state: none (static content).
 * Public API: AUTOPILOT_ROUTES, AUTOPILOT_PLANS
 * Depends on: none
 *
 * Each waypoint has its own arrival tolerance (logical units). The last waypoint's tolerance is the
 * "arrived near the target" threshold. Waypoints must leave room for the player body (half size 8).
 */
export const AUTOPILOT_ROUTES = [
  {
    id: "CH01-A01-R01",
    areaId: "CH01-A01",
    targetLabel: "伊芙附近",
    // Marker shown as the current target once the route is completed.
    targetMarkerId: "CH01-A01-NPC-EVE",
    waypoints: [
      { x: 200, y: 315, tolerance: 6 },
      { x: 440, y: 315, tolerance: 6 },
      // Pass east of the ancient tree before turning north, so the body never clips it.
      { x: 530, y: 315, tolerance: 6 },
      { x: 530, y: 280, tolerance: 6 },
    ],
  },
  {
    id: "CH01-A01-R02",
    areaId: "CH01-A01",
    targetLabel: "村庄出口",
    targetMarkerId: "CH01-A01-EXIT-FOREST",
    waypoints: [
      // East along the plaza, north on the side road, then east along the forest road.
      { x: 592, y: 280, tolerance: 6 },
      { x: 592, y: 122, tolerance: 6 },
      // Inside the exit trigger (896..928, 106..138); reaching it is confirmed by rules, not by this point.
      { x: 912, y: 122, tolerance: 6 },
    ],
  },
];

/**
 * Ordered autopilot plans. Step kinds:
 * - walk: follow routeId; done when every waypoint is reached, or, with untilStage, when rules have
 *   set progress.stage to that value.
 * - interact: send one interact intent at npcId; done when eventId is completed.
 */
export const AUTOPILOT_PLANS = [
  {
    id: "CH01-A01-PLAN",
    areaId: "CH01-A01",
    steps: [
      { kind: "walk", routeId: "CH01-A01-R01" },
      { kind: "interact", npcId: "CH01-NPC-EVE", eventId: "CH01-E002" },
      { kind: "walk", routeId: "CH01-A01-R02", untilStage: "exit_reached" },
    ],
  },
];
