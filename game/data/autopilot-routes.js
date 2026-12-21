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
  {
    // 0037: along the A04 walkway through CH01-CP06 (x 100..112), then up to stand below the source core.
    id: "CH01-A04-R01",
    areaId: "CH01-A04",
    targetLabel: "源流核心",
    targetMarkerId: "CH01-A04-CORE",
    waypoints: [
      { x: 60, y: 270, tolerance: 6 },
      { x: 240, y: 270, tolerance: 6 },
      { x: 240, y: 236, tolerance: 6 },
    ],
  },
  {
    id: "CH01-A04-R02",
    areaId: "CH01-A04",
    targetLabel: "导流阀",
    targetMarkerId: "CH01-A04-VALVE",
    waypoints: [
      { x: 240, y: 270, tolerance: 6 },
      { x: 560, y: 270, tolerance: 6 },
      { x: 560, y: 332, tolerance: 6 },
    ],
  },
  {
    // Through the opened sluice gate; valid only after CH01-E006.
    id: "CH01-A04-R03",
    areaId: "CH01-A04",
    targetLabel: "通往源流节点",
    targetMarkerId: "CH01-A04-EXIT-NODE",
    waypoints: [
      { x: 560, y: 270, tolerance: 6 },
      { x: 944, y: 270, tolerance: 6 },
    ],
  },
  {
    // Through CH01-CP07 (x 100..112) to stand below the node, within its interaction radius.
    id: "CH01-A05-R01",
    areaId: "CH01-A05",
    targetLabel: "源流节点",
    targetMarkerId: "CH01-A05-NODE",
    waypoints: [
      { x: 60, y: 272, tolerance: 6 },
      { x: 480, y: 272, tolerance: 6 },
    ],
  },
  {
    id: "CH01-A05-R02",
    areaId: "CH01-A05",
    targetLabel: "沿水道小路返回村庄",
    targetMarkerId: "CH01-A05-EXIT-RETURN",
    waypoints: [
      { x: 520, y: 272, tolerance: 6 },
      { x: 944, y: 272, tolerance: 6 },
    ],
  },
  {
    id: "CH01-A06-R01",
    areaId: "CH01-A06",
    targetLabel: "回程起点",
    targetMarkerId: "CH01-A06-NPC-EVE",
    waypoints: [{ x: 944, y: 122, tolerance: 6 }, { x: 700, y: 122, tolerance: 6 }],
  },
  {
    id: "CH01-A06-R02",
    areaId: "CH01-A06",
    targetLabel: "村庄古树广场",
    targetMarkerId: "CH01-A06-NPC-EVE",
    waypoints: [{ x: 592, y: 122, tolerance: 6 }, { x: 592, y: 280, tolerance: 6 }],
  },
  {
    id: "CH01-A06-R03",
    areaId: "CH01-A06",
    targetLabel: "伊芙",
    targetMarkerId: "CH01-A06-NPC-EVE",
    waypoints: [{ x: 548, y: 280, tolerance: 6 }],
  },
  {
    id: "CH01-A06-R04",
    areaId: "CH01-A06",
    targetLabel: "上游方向标记",
    targetMarkerId: "CH01-A06-DIRECTION",
    waypoints: [{ x: 530, y: 315, tolerance: 6 }, { x: 45, y: 315, tolerance: 6 }],
  },
  {
    id: "CH01-A06-R05",
    areaId: "CH01-A06",
    targetLabel: "前往上游",
    targetMarkerId: "CH01-A06-EXIT-UPSTREAM",
    waypoints: [{ x: 45, y: 315, tolerance: 4 }, { x: 16, y: 315, tolerance: 4 }],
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
      { kind: "walk", routeId: "CH01-A03-R04", untilStage: "waterway_ruins" },
    ],
    next: "CH01-A04-PLAN",
  },
  {
    // 0037: step 0 is the step of CH01-CP06. The autopilot always takes the first perception (CH01-E003)
    // before the valve, although nothing requires it.
    id: "CH01-A04-PLAN",
    areaId: "CH01-A04",
    steps: [
      { kind: "walk", routeId: "CH01-A04-R01" },
      { kind: "interact", targetId: "CH01-OBS-SOURCE-CORE", eventId: "CH01-E003" },
      { kind: "walk", routeId: "CH01-A04-R02" },
      { kind: "interact", targetId: "CH01-MECH-DIVERSION-VALVE", eventId: "CH01-E006" },
      { kind: "walk", routeId: "CH01-A04-R03", untilStage: "source_node" },
    ],
    next: "CH01-A05-PLAN",
  },
  {
    // Step 0 is the step of CH01-CP07; the exit leads back to the village.
    id: "CH01-A05-PLAN",
    areaId: "CH01-A05",
    steps: [
      { kind: "walk", routeId: "CH01-A05-R01" },
      { kind: "interact", targetId: "CH01-MECH-SOURCE-NODE", eventId: "CH01-E007" },
      { kind: "walk", routeId: "CH01-A05-R02", untilStage: "village_return" },
    ],
    next: "CH01-A06-PLAN",
  },
  {
    id: "CH01-A06-PLAN",
    areaId: "CH01-A06",
    steps: [
      { kind: "walk", routeId: "CH01-A06-R01" },
      { kind: "walk", routeId: "CH01-A06-R02" },
      { kind: "walk", routeId: "CH01-A06-R03" },
      { kind: "interact", targetId: "CH01-NPC-EVE-END", eventId: "CH01-E009" },
      { kind: "walk", routeId: "CH01-A06-R04" },
      { kind: "interact", targetId: "CH01-OBS-UPSTREAM-DIRECTION", eventId: "CH01-E010" },
      { kind: "walk", routeId: "CH01-A06-R05", untilStage: "chapter_complete" },
    ],
  },
];
