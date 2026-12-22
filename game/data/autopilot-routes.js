/**
 * @module data/autopilot-routes
 * Responsibility: ordered waypoint routes the autopilot follows; no general pathfinding.
 * Owns state: none (static content).
 * Public API: AUTOPILOT_ROUTES, AUTOPILOT_PLANS
 * Depends on: none
 *
 * Each waypoint has its own arrival tolerance (logical units). The last waypoint's tolerance is the
 * "arrived near the target" threshold. Waypoints must leave room for the player body (half size 8).
 *
 * Longer than 400 lines on purpose (standard 3.3): one list of coordinates, read area by area.
 */
export const AUTOPILOT_ROUTES = [
  {
    id: "CH01-A01-R01",
    areaId: "CH01-A01",
    targetLabel: "伊芙附近",
    // Marker shown as the current target once the route is completed.
    targetMarkerId: "CH01-A01-NPC-EVE",
    waypoints: [
      // Along the main road between the houses and the dry canal, onto the plaza's south edge.
      { x: 256, y: 350, tolerance: 6 },
      { x: 512, y: 350, tolerance: 6 },
    ],
  },
  {
    id: "CH01-A01-R03",
    areaId: "CH01-A01",
    targetLabel: "村庄出口",
    targetMarkerId: "CH01-A01-EXIT-FOREST",
    waypoints: [
      // East past Eve, between the tree bed and the field fence, to the corner of the field.
      { x: 512, y: 356, tolerance: 4 },
      { x: 604, y: 356, tolerance: 6 },
      { x: 604, y: 326, tolerance: 4 },
      { x: 712, y: 326, tolerance: 4 },
    ],
  },
  {
    id: "CH01-A01-R02",
    areaId: "CH01-A01",
    targetLabel: "村庄出口",
    targetMarkerId: "CH01-A01-EXIT-FOREST",
    waypoints: [
      // On from the field, up the paved forest road.
      { x: 712, y: 205, tolerance: 4 },
      { x: 785, y: 205, tolerance: 4 },
      { x: 785, y: 160, tolerance: 4 },
      { x: 822, y: 160, tolerance: 4 },
      // Inside the exit trigger (802..846, 8..36); reaching it is confirmed by rules, not by this point.
      { x: 822, y: 20, tolerance: 6 },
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
      { x: 560, y: 270, tolerance: 6 },
      { x: 560, y: 332, tolerance: 6 },
    ],
  },
  {
    // To CH01-CP10, where the maintenance room opens into the hall; the fight follows.
    id: "CH01-A04-R04",
    areaId: "CH01-A04",
    targetLabel: "导流大厅",
    targetMarkerId: "CH01-A04-VALVE",
    waypoints: [
      { x: 240, y: 270, tolerance: 6 },
      { x: 404, y: 270, tolerance: 6 },
    ],
  },
  {
    // From wherever the fight ended to the branch board.
    id: "CH01-A04-R05",
    areaId: "CH01-A04",
    targetLabel: "支渠挡板",
    targetMarkerId: "CH01-A04-BRANCH-BOARD",
    waypoints: [
      { x: 560, y: 270, tolerance: 6 },
      { x: 690, y: 262, tolerance: 4 },
    ],
  },
  {
    // Full route: a look at the guardian, then the valve before the board is raised.
    id: "CH01-A04-X05",
    areaId: "CH01-A04",
    targetLabel: "停下的守护者",
    targetMarkerId: "CH01-A04-GUARDIAN",
    waypoints: [
      { x: 520, y: 300, tolerance: 6 },
      { x: 480, y: 410, tolerance: 6 },
    ],
  },
  {
    id: "CH01-A04-X06",
    areaId: "CH01-A04",
    targetLabel: "导流阀",
    targetMarkerId: "CH01-A04-VALVE",
    waypoints: [{ x: 560, y: 332, tolerance: 6 }],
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
    waypoints: [{ x: 822, y: 52, tolerance: 6 }, { x: 822, y: 160, tolerance: 4 }],
  },
  {
    id: "CH01-A06-R02",
    areaId: "CH01-A06",
    targetLabel: "村庄古树广场",
    targetMarkerId: "CH01-A06-NPC-EVE",
    waypoints: [
      { x: 785, y: 160, tolerance: 4 },
      { x: 785, y: 205, tolerance: 4 },
      { x: 712, y: 205, tolerance: 4 },
      { x: 712, y: 326, tolerance: 4 },
    ],
  },
  {
    id: "CH01-A06-R03",
    areaId: "CH01-A06",
    targetLabel: "伊芙",
    targetMarkerId: "CH01-A06-NPC-EVE",
    // Along the edge of the canal, past its shallow water, then to her.
    waypoints: [{ x: 640, y: 350, tolerance: 4 }, { x: 568, y: 350, tolerance: 6 }],
  },
  {
    id: "CH01-A06-R04",
    areaId: "CH01-A06",
    targetLabel: "上游方向标记",
    targetMarkerId: "CH01-A06-DIRECTION",
    // Back the way the player came, to the sign beside the road.
    waypoints: [
      { x: 604, y: 350, tolerance: 4 },
      { x: 604, y: 326, tolerance: 4 },
      { x: 712, y: 326, tolerance: 4 },
      { x: 712, y: 205, tolerance: 4 },
      { x: 785, y: 205, tolerance: 4 },
      { x: 785, y: 160, tolerance: 4 },
      { x: 822, y: 150, tolerance: 4 },
    ],
  },
  {
    id: "CH01-A06-R05",
    areaId: "CH01-A06",
    targetLabel: "前往上游",
    targetMarkerId: "CH01-A06-EXIT-UPSTREAM",
    waypoints: [{ x: 822, y: 150, tolerance: 6 }, { x: 822, y: 20, tolerance: 6 }],
  },
  {
    // 0168: to the old waterline on the canal wall, on the way to Eve.
    id: "CH01-A06-X01",
    areaId: "CH01-A06",
    targetLabel: "水渠边的水痕",
    targetMarkerId: "CH01-A06-WATERLINE",
    waypoints: [{ x: 640, y: 346, tolerance: 4 }, { x: 620, y: 362, tolerance: 4 }],
  },
  // 0093: detour routes of the full-content demo route; the main route never walks them.
  {
    // 0177: to the well, round the tree and past the water jars, and back; clear of CH01-CP02.
    id: "CH01-A01-X01",
    areaId: "CH01-A01",
    targetLabel: "村口的井",
    targetMarkerId: "CH01-A01-WELL",
    waypoints: [
      { x: 440, y: 350, tolerance: 4 },
      { x: 440, y: 168, tolerance: 2 },
      { x: 262, y: 168, tolerance: 2 },
      { x: 262, y: 186, tolerance: 4 },
    ],
  },
  {
    id: "CH01-A01-X02",
    areaId: "CH01-A01",
    targetLabel: "村庄出口",
    targetMarkerId: "CH01-A01-EXIT-FOREST",
    waypoints: [
      { x: 262, y: 168, tolerance: 2 },
      { x: 440, y: 168, tolerance: 2 },
      { x: 440, y: 350, tolerance: 4 },
    ],
  },
  {
    // From the creek trace round the fallen log, up the side path to below the old facility record.
    id: "CH01-A02-X01",
    areaId: "CH01-A02",
    targetLabel: "旧设施观察点",
    targetMarkerId: "CH01-A02-LOOKOUT",
    waypoints: [
      { x: 392, y: 195, tolerance: 6 },
      { x: 508, y: 195, tolerance: 6 },
      { x: 508, y: 130, tolerance: 6 },
      { x: 648, y: 130, tolerance: 6 },
      { x: 648, y: 76, tolerance: 4 },
    ],
  },
  {
    // Back the same way to where the main route CH01-A02-R02 starts (a straight line would cut the log).
    id: "CH01-A02-X02",
    areaId: "CH01-A02",
    targetLabel: "通往枯溪深林",
    targetMarkerId: "CH01-A02-EXIT-DEEP-FOREST",
    waypoints: [
      { x: 648, y: 130, tolerance: 6 },
      { x: 508, y: 130, tolerance: 6 },
      { x: 508, y: 195, tolerance: 6 },
      { x: 392, y: 195, tolerance: 6 },
    ],
  },
  {
    // After the gate is open (the encounter is over): south past the encounter space, to the tracks.
    id: "CH01-A03-X01",
    areaId: "CH01-A03",
    targetLabel: "动物痕迹",
    targetMarkerId: "CH01-A03-TRACKS",
    waypoints: [
      { x: 640, y: 250, tolerance: 6 },
      { x: 520, y: 250, tolerance: 6 },
      { x: 520, y: 448, tolerance: 6 },
      { x: 380, y: 448, tolerance: 4 },
    ],
  },
  {
    // Back to the opened gate, where the main route CH01-A03-R04 starts.
    id: "CH01-A03-X02",
    areaId: "CH01-A03",
    targetLabel: "通往旧水道",
    targetMarkerId: "CH01-A03-EXIT-RUINS",
    waypoints: [
      { x: 520, y: 448, tolerance: 6 },
      { x: 520, y: 250, tolerance: 6 },
      { x: 640, y: 250, tolerance: 6 },
      { x: 640, y: 140, tolerance: 6 },
    ],
  },
  {
    // Side room (0058-0061): from below the core onto the walkway, to the positioning mechanism.
    id: "CH01-A04-X01",
    areaId: "CH01-A04",
    targetLabel: "定位机构",
    targetMarkerId: "CH01-A04-POSITIONING-LOCK",
    waypoints: [
      { x: 240, y: 262, tolerance: 6 },
      { x: 336, y: 262, tolerance: 4 },
    ],
  },
  {
    // West along the walkway to the tool tray, stopping east of the CH01-CP06 trigger (x 100-112).
    id: "CH01-A04-X02",
    areaId: "CH01-A04",
    targetLabel: "工具托盘",
    targetMarkerId: "CH01-A04-TOOL-TRAY",
    waypoints: [{ x: 124, y: 262, tolerance: 4 }],
  },
  {
    id: "CH01-A04-X03",
    areaId: "CH01-A04",
    targetLabel: "定位机构",
    targetMarkerId: "CH01-A04-POSITIONING-LOCK",
    waypoints: [{ x: 336, y: 262, tolerance: 4 }],
  },
  {
    id: "CH01-A04-X04",
    areaId: "CH01-A04",
    targetLabel: "封存柜",
    targetMarkerId: "CH01-A04-SEALED-CABINET",
    waypoints: [
      { x: 240, y: 310, tolerance: 6 },
      { x: 142, y: 372, tolerance: 4 },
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
 * - probe (0093): send one interact intent at targetId that rules are expected to refuse (to show the
 *   refusal and its hint); done after a short wait if eventId has not started.
 * detour: true (0093) marks a step of the full-content demo route (?route=full) only: the main route
 *   skips it. A detour never holds a checkpoint, never starts or ends a plan, and the main route's steps
 *   must work with every detour left out.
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
      // 0177 detours: the well, and the field beside the way out.
      { kind: "walk", routeId: "CH01-A01-X01", detour: true },
      { kind: "interact", targetId: "CH01-OBS-VILLAGE-WELL", eventId: "CH01-E022", detour: true },
      { kind: "walk", routeId: "CH01-A01-X02", detour: true },
      { kind: "walk", routeId: "CH01-A01-R03" },
      { kind: "interact", targetId: "CH01-OBS-VILLAGE-FIELD", eventId: "CH01-E023", detour: true },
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
      // 0093 detour: the optional old facility record (0046).
      { kind: "walk", routeId: "CH01-A02-X01", detour: true },
      { kind: "interact", targetId: "CH01-OBS-OLD-FACILITY-RECORD", eventId: "CH01-E013", detour: true },
      { kind: "walk", routeId: "CH01-A02-X02", detour: true },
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
      // 0093 detour: the optional animal tracks (0069), after CH01-CP05 so no checkpoint step moves.
      { kind: "walk", routeId: "CH01-A03-X01", detour: true },
      { kind: "interact", targetId: "CH01-OBS-ANIMAL-TRACKS", eventId: "CH01-E014", detour: true },
      { kind: "walk", routeId: "CH01-A03-X02", detour: true },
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
      // 0093 detour: the side room (0058-0061). The mechanism is tried first without the pin, to show
      // the refusal hint, then the tray, the mechanism and the cabinet in order.
      { kind: "walk", routeId: "CH01-A04-X01", detour: true },
      { kind: "probe", targetId: "CH01-MECH-A04-POSITIONING-LOCK", eventId: "CH01-E016", detour: true },
      { kind: "walk", routeId: "CH01-A04-X02", detour: true },
      { kind: "interact", targetId: "CH01-OBS-A04-TOOL-TRAY", eventId: "CH01-E015", detour: true },
      { kind: "walk", routeId: "CH01-A04-X03", detour: true },
      { kind: "interact", targetId: "CH01-MECH-A04-POSITIONING-LOCK", eventId: "CH01-E016", detour: true },
      { kind: "walk", routeId: "CH01-A04-X04", detour: true },
      { kind: "interact", targetId: "CH01-OBS-A04-SEALED-CABINET", eventId: "CH01-E017", detour: true },
      // The step of CH01-CP10, then the guardian. The full route also looks at it afterwards and tries the
      // valve first, which shows the water falling back from the board.
      { kind: "walk", routeId: "CH01-A04-R04" },
      { kind: "combat", encounterId: "CH01-ENC-GUARDIAN", eventId: "CH01-E018" },
      { kind: "walk", routeId: "CH01-A04-X05", detour: true },
      { kind: "interact", targetId: "CH01-OBS-A04-GUARDIAN", eventId: "CH01-E019", detour: true },
      { kind: "walk", routeId: "CH01-A04-X06", detour: true },
      { kind: "probe", targetId: "CH01-MECH-DIVERSION-VALVE", eventId: "CH01-E006", detour: true },
      { kind: "walk", routeId: "CH01-A04-R05" },
      { kind: "interact", targetId: "CH01-MECH-A04-BRANCH-BOARD", eventId: "CH01-E020" },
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
      { kind: "walk", routeId: "CH01-A06-X01", detour: true },
      { kind: "interact", targetId: "CH01-OBS-CANAL-WATERLINE", eventId: "CH01-E021", detour: true },
      { kind: "walk", routeId: "CH01-A06-R03" },
      { kind: "interact", targetId: "CH01-NPC-EVE-END", eventId: "CH01-E009" },
      { kind: "walk", routeId: "CH01-A06-R04" },
      { kind: "interact", targetId: "CH01-OBS-UPSTREAM-DIRECTION", eventId: "CH01-E010" },
      { kind: "walk", routeId: "CH01-A06-R05", untilStage: "chapter_complete" },
    ],
  },
];
