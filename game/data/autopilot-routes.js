/**
 * @module data/autopilot-routes
 * Responsibility: ordered waypoint routes the autopilot follows; no general pathfinding.
 * Owns state: none (static content).
 * Public API: AUTOPILOT_ROUTES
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
];
