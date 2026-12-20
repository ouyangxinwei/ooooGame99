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
  {
    id: "CH01-A02-R01",
    areaId: "CH01-A02",
    targetLabel: "异常水痕",
    targetMarkerId: "CH01-A02-TRACE",
    waypoints: [
      // East along the trail through CH01-CP03 (x 100..112), then down the spur to stand beside the trace.
      { x: 70, y: 130, tolerance: 6 },
      { x: 150, y: 130, tolerance: 6 },
      { x: 302, y: 130, tolerance: 6 },
      { x: 302, y: 190, tolerance: 6 },
    ],
  },
  {
    id: "CH01-A02-R02",
    areaId: "CH01-A02",
    targetLabel: "A02 出口",
    targetMarkerId: "CH01-A02-EXIT-DEEP-FOREST",
    waypoints: [
      // Around the fallen log on the bend, back up to the trail, then east to the exit trigger.
      { x: 392, y: 195, tolerance: 6 },
      { x: 508, y: 195, tolerance: 6 },
      { x: 508, y: 130, tolerance: 6 },
      { x: 944, y: 130, tolerance: 6 },
    ],
  },
  {
    // 0035 decision 3: ends west of the reserved encounter space (x 260), passing CH01-CP04.
    id: "CH01-A03-R01",
    areaId: "CH01-A03",
    targetLabel: "森林入口",
    targetMarkerId: "CH01-A03-BARRIER",
    waypoints: [
      { x: 60, y: 300, tolerance: 6 },
      { x: 240, y: 300, tolerance: 6 },
    ],
  },
  {
    id: "CH01-A03-R02",
    areaId: "CH01-A03",
    targetLabel: "堵住的维护入口",
    targetMarkerId: "CH01-A03-BARRIER",
    waypoints: [
      // From the encounter space east, north up the path through CH01-CP05, then east into the corridor
      // before the barrier.
      { x: 520, y: 300, tolerance: 6 },
      { x: 520, y: 140, tolerance: 6 },
      { x: 724, y: 140, tolerance: 6 },
    ],
  },
  {
    id: "CH01-A03-R03",
    areaId: "CH01-A03",
    targetLabel: "操作装置",
    targetMarkerId: "CH01-A03-GATE-LEVER",
    waypoints: [
      { x: 640, y: 140, tolerance: 6 },
      { x: 640, y: 200, tolerance: 6 },
    ],
  },
  {
    // Through the opened maintenance entrance (the gate); valid only after CH01-E005.
    id: "CH01-A03-R04",
    areaId: "CH01-A03",
    targetLabel: "旧水道入口",
    targetMarkerId: "CH01-A03-EXIT-RUINS",
    waypoints: [
      { x: 640, y: 140, tolerance: 6 },
      { x: 944, y: 140, tolerance: 6 },
    ],
  },
];

/**
 * Ordered autopilot plans. Step kinds:
 * - walk: follow routeId; done when every waypoint is reached, or, with untilStage, when rules have
 *   set progress.stage to that value.
 * - interact: send one interact intent at targetId (an NPC or an observable thing); done when eventId
 *   is completed.
 * - combat (0036): fight encounterId with move and attack intents under the same rules as a player;
 *   done when eventId (the encounter's event) is completed.
 * next: the plan that follows once this one is done; the autopilot switches to it only after rules have
 *   moved the player into that plan's area.
 */
export const AUTOPILOT_PLANS = [
  {
    id: "CH01-A01-PLAN",
    areaId: "CH01-A01",
    steps: [
      { kind: "walk", routeId: "CH01-A01-R01" },
      { kind: "interact", targetId: "CH01-NPC-EVE", eventId: "CH01-E002" },
      { kind: "walk", routeId: "CH01-A01-R02", untilStage: "creek_trail" },
    ],
    next: "CH01-A02-PLAN",
  },
  {
    id: "CH01-A02-PLAN",
    areaId: "CH01-A02",
    steps: [
      { kind: "walk", routeId: "CH01-A02-R01" },
      { kind: "interact", targetId: "CH01-OBS-CREEK-TRACE", eventId: "CH01-E011" },
      { kind: "walk", routeId: "CH01-A02-R02", untilStage: "forest_deep" },
    ],
    next: "CH01-A03-PLAN",
  },
  {
    // 0035 decision 3: step 0 ends west of the reserved encounter space and is the step of CH01-CP04;
    // 0036 inserts the combat step after it, and step 2 is the step of CH01-CP05.
    id: "CH01-A03-PLAN",
    areaId: "CH01-A03",
    steps: [
      { kind: "walk", routeId: "CH01-A03-R01" },
      { kind: "combat", encounterId: "CH01-ENC-FOREST", eventId: "CH01-E004" },
      { kind: "walk", routeId: "CH01-A03-R02" },
      { kind: "interact", targetId: "CH01-OBS-FOREST-BARRIER", eventId: "CH01-E012" },
      { kind: "walk", routeId: "CH01-A03-R03" },
      { kind: "interact", targetId: "CH01-MECH-FOREST-GATE", eventId: "CH01-E005" },
      { kind: "walk", routeId: "CH01-A03-R04", untilStage: "forest_exit_reached" },
    ],
  },
];
