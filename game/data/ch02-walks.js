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
const act = (targetId, eventId) => ({ kind: "interact", targetId, eventId });
/** Only on the full route: a walk to something optional, and looking at it. */
const detour = (routeId, targetId, eventId) => [walk(routeId, { detour: true }), { ...act(targetId, eventId), detour: true }];
const turn = (targetId, to) => ({ kind: "operate", targetId, to });
const checkpoint = (number, name, areaId, [x, y], facing, planId, more = {}) => ({ id: `CH02-CP${number}`, name, chapterId: "CH02", areaId, position: { x, y }, facing, planId, planStepIndex: 0, ...more, saveable: true });

export const CH02_WALKS = {
  checkpoints: [
    // Reached by going on from chapter 1, never by walking.
    checkpoint("01", "商路起点", "CH02-A01", [60, 300], "east", "CH02-A01-PLAN"),
    checkpoint("02", "驿站前", "CH02-A02", [50, 402], "east", "CH02-A02-PLAN", { trigger: { x: 44, y: 56, w: 12, h: 420 } }),
    checkpoint("03", "城市外围", "CH02-A03", [50, 402], "east", "CH02-A03-PLAN", { trigger: { x: 44, y: 70, w: 12, h: 470 } }),
    checkpoint("04", "生活区", "CH02-A04", [46, 300], "east", "CH02-A04-PLAN", { trigger: { x: 40, y: 0, w: 12, h: 540 } }),
    checkpoint("05", "分站前", "CH02-A05", [620, 478], "north", "CH02-A05-PLAN", { trigger: { x: 584, y: 472, w: 72, h: 12 } }),
    // Beside the shaft, once there is a reason to go down.
    checkpoint("06", "检修井前", "CH02-A04", [326, 496], "north", "CH02-A04-BELOW-PLAN", { planStepIndex: 1, requiresFlags: ["ch02_gauge_seen"], trigger: { x: 262, y: 476, w: 128, h: 40 } }),
    checkpoint("07", "输水廊道", "CH02-A06", [50, 280], "east", "CH02-A06-PLAN", { trigger: { x: 44, y: 0, w: 12, h: 540 } }),
    checkpoint("08", "蓄水室", "CH02-A07", [50, 280], "east", "CH02-A07-PLAN", { trigger: { x: 44, y: 0, w: 12, h: 540 } }),
    checkpoint("09", "守卫前", "CH02-A08", [50, 280], "east", "CH02-A08-PLAN", { trigger: { x: 44, y: 0, w: 12, h: 540 } }),
    // As at the end of chapter 1: in front of the open way, before the last steps.
    checkpoint("10", "第二章完成", "CH02-A08", [866, 280], "east", "CH02-A08-PLAN", { planStepIndex: 6, requiresFlags: ["ch02_completed"], trigger: { x: 842, y: 236, w: 60, h: 88 } }),
  ],
  routes: [
    route("CH02-A01-R01", "CH02-A01", "CH02-A01-EXIT-EAST", "驿站峡谷", [[60, 300], [316, 300], [316, 440], [508, 440], [508, 300], [630, 300]]),
    route("CH02-A01-R02", "CH02-A01", "CH02-A01-EXIT-EAST", "驿站峡谷", [[880, 300], [936, 300]]),
    route("CH02-A02-R01", "CH02-A02", "CH02-A02-VAYNE", "维恩", [[50, 402], [690, 402], [698, 392]]),
    route("CH02-A02-R02", "CH02-A02", "CH02-A02-CORE", "源流核心", [[690, 402], [300, 402], [284, 226]]),
    route("CH02-A02-X01", "CH02-A02", "CH02-A02-RECORD", "商旅旧记录", [[284, 250], [130, 250], [130, 204]]),
    route("CH02-A02-X02", "CH02-A02", "CH02-A02-STONE-A", "石槽一", [[130, 250], [284, 250]]),
    route("CH02-A02-R03", "CH02-A02", "CH02-A02-STONE-A", "石槽一", [[300, 226], [354, 194]]),
    route("CH02-A02-R04", "CH02-A02", "CH02-A02-STONE-C", "石槽三", [[354, 300]]),
    route("CH02-A02-R05", "CH02-A02", "CH02-A02-STONE-D", "石槽四", [[354, 350], [520, 346]]),
    route("CH02-A02-R06", "CH02-A02", "CH02-A02-VAYNE-INSIDE", "维恩", [[560, 380], [762, 380], [762, 230], [780, 192]]),
    route("CH02-A02-R07", "CH02-A02", "CH02-A02-EXIT-EAST", "古代城市", [[762, 230], [762, 402], [936, 402]]),
    route("CH02-A03-R01", "CH02-A03", "CH02-A03-EXIT-EAST", "城门", [[50, 402], [150, 402]]),
    route("CH02-A03-R02", "CH02-A03", "CH02-A03-EXIT-EAST", "生活区", [[440, 402], [884, 402]]),
    route("CH02-A03-X01", "CH02-A03", "CH02-A03-OUTLET", "住宅的出水口", [[884, 388]]),
    route("CH02-A03-R03", "CH02-A03", "CH02-A03-EXIT-EAST", "生活区", [[884, 402], [936, 402]]),
    route("CH02-A04-R01", "CH02-A04", "CH02-A04-KEEPER", "看井的人", [[46, 300], [340, 300], [408, 330]]),
    route("CH02-A04-R02", "CH02-A04", "CH02-A04-EXIT-NORTH", "调节分站", [[430, 344], [620, 344], [620, 8]]),
    route("CH02-A05-R01", "CH02-A05", "CH02-A05-THERON", "瑟恩", [[620, 500], [620, 400], [462, 368]]),
    route("CH02-A05-R02", "CH02-A05", "CH02-A05-GAUGE", "刻度盘", [[640, 384], [672, 206]]),
    route("CH02-A05-R03", "CH02-A05", "CH02-A05-EXIT-SOUTH", "生活区", [[640, 384], [620, 440], [620, 532]]),
    route("CH02-A04-R03", "CH02-A04", "CH02-A04-SHAFT", "检修井", [[620, 60], [620, 360], [420, 400]]),
    route("CH02-A04-R04", "CH02-A04", "CH02-A04-SHAFT", "检修井", [[410, 500], [326, 496]]),
    route("CH02-A04-X01", "CH02-A04", "CH02-A04-LETTER", "伊芙的信", [[410, 500], [620, 400], [650, 316]]),
    route("CH02-A04-X02", "CH02-A04", "CH02-A04-SHAFT", "检修井", [[620, 400], [410, 500]]),
    route("CH02-A04-R05", "CH02-A04", "CH02-A04-SHAFT", "检修井", [[326, 496]]),
    route("CH02-A04-R06", "CH02-A04", "CH02-A04-SHAFT", "检修井", [[326, 488], [326, 450]]),
    route("CH02-A06-R01", "CH02-A06", "CH02-A06-GATE", "分水闸", [[34, 280], [130, 280]]),
    route("CH02-A06-R02", "CH02-A06", "CH02-A06-BOARD", "旁路的挡板", [[400, 280], [740, 280], [780, 244]]),
    route("CH02-A06-R03", "CH02-A06", "CH02-A06-GATE", "分水闸", [[702, 234]]),
    route("CH02-A06-X01", "CH02-A06", "CH02-A06-DRIP", "滴水的墙脚", [[640, 290], [580, 344]]),
    route("CH02-A06-X02", "CH02-A06", "CH02-A06-NOTES", "维护记录", [[580, 400], [556, 432]]),
    route("CH02-A06-X03", "CH02-A06", "CH02-A06-EXIT-EAST", "蓄水室", [[580, 410], [580, 344], [640, 290]]),
    route("CH02-A06-R04", "CH02-A06", "CH02-A06-EXIT-EAST", "蓄水室", [[720, 280], [946, 280]]),
    route("CH02-A07-R01", "CH02-A07", "CH02-A07-WHEEL-WEST", "西岸水轮", [[30, 280], [200, 300], [262, 332]]),
    route("CH02-A07-R02", "CH02-A07", "CH02-A07-WHEEL-EAST", "对岸水轮", [[270, 320], [460, 320], [480, 334]]),
    route("CH02-A07-R03", "CH02-A07", "CH02-A07-CRANK", "大厅闸门的绞盘", [[560, 220], [780, 220], [874, 236]]),
    route("CH02-A07-X01", "CH02-A07", "CH02-A07-LATCH", "检修门的门闩", [[830, 100]]),
    route("CH02-A07-X02", "CH02-A07", "CH02-A07-EXIT-EAST", "守卫大厅", [[860, 236]]),
    route("CH02-A07-R04", "CH02-A07", "CH02-A07-EXIT-EAST", "守卫大厅", [[860, 280], [946, 280]]),
    route("CH02-A08-R01", "CH02-A08", "CH02-A08-DEEP-WAY", "闸口守卫", [[30, 280], [220, 280]]),
    route("CH02-A08-R02", "CH02-A08", "CH02-A08-DEEP-WAY", "深层入口", [[838, 260], [866, 280]]),
    route("CH02-A08-R03", "CH02-A08", "CH02-A08-EXIT-DEEP", "深层入口", [[866, 280], [946, 280]]),
    route("CH02-A08-R04", "CH02-A08", "CH02-A08-RECORD", "记录台", [[780, 280], [838, 200]]),
  ],
  plans: [
    {
      id: "CH02-A01-PLAN",
      areaId: "CH02-A01",
      next: "CH02-A02-PLAN",
      steps: [walk("CH02-A01-R01"), { kind: "combat", encounterId: "CH02-ENC-ROAD", eventId: "CH02-E002" }, walk("CH02-A01-R02", { untilExit: "CH02-A01-EXIT-EAST" })],
    },
    {
      id: "CH02-A02-PLAN",
      areaId: "CH02-A02",
      next: "CH02-A03-PLAN",
      steps: [
        walk("CH02-A02-R01"), act("CH02-A02-VAYNE", "CH02-E003"),
        walk("CH02-A02-R02"), act("CH02-A02-CORE", "CH02-E004"),
        ...detour("CH02-A02-X01", "CH02-A02-RECORD", "CH02-E022"), walk("CH02-A02-X02", { detour: true }),
        walk("CH02-A02-R03"), turn("CH02-A02-STONE-A", 2),
        walk("CH02-A02-R04"), turn("CH02-A02-STONE-C", 0),
        walk("CH02-A02-R05"), turn("CH02-A02-STONE-D", 1),
        walk("CH02-A02-R06"), act("CH02-A02-VAYNE-INSIDE", "CH02-E006"),
        walk("CH02-A02-R07", { untilExit: "CH02-A02-EXIT-EAST" }),
      ],
    },
    {
      id: "CH02-A03-PLAN",
      areaId: "CH02-A03",
      next: "CH02-A04-PLAN",
      steps: [walk("CH02-A03-R01"), { kind: "combat", encounterId: "CH02-ENC-GATE", eventId: "CH02-E007" }, walk("CH02-A03-R02"), ...detour("CH02-A03-X01", "CH02-A03-OUTLET", "CH02-E023"), walk("CH02-A03-R03", { untilExit: "CH02-A03-EXIT-EAST" })],
    },
    { id: "CH02-A04-PLAN", areaId: "CH02-A04", next: "CH02-A05-PLAN", steps: [walk("CH02-A04-R01"), act("CH02-A04-KEEPER", "CH02-E008"), walk("CH02-A04-R02", { untilExit: "CH02-A04-EXIT-NORTH" })] },
    {
      id: "CH02-A05-PLAN",
      areaId: "CH02-A05",
      next: "CH02-A04-BELOW-PLAN",
      steps: [walk("CH02-A05-R01"), act("CH02-A05-THERON", "CH02-E009"), walk("CH02-A05-R02"), act("CH02-A05-GAUGE", "CH02-E010"), walk("CH02-A05-R03", { untilExit: "CH02-A05-EXIT-SOUTH" })],
    },
    // The second visit to the quarter: down the road and round to the shaft.
    // What is optional comes after the shaft: saves made there keep their place in the plan.
    { id: "CH02-A04-BELOW-PLAN", areaId: "CH02-A04", next: "CH02-A06-PLAN", startsWithFlags: ["ch02_gauge_seen"], steps: [walk("CH02-A04-R03"), walk("CH02-A04-R04"), ...detour("CH02-A04-X01", "CH02-A04-LETTER", "CH02-E027"), walk("CH02-A04-X02", { detour: true }), walk("CH02-A04-R05"), act("CH02-A04-SHAFT", "CH02-E011"), walk("CH02-A04-R06", { untilExit: "CH02-A04-EXIT-DOWN" })] },
    {
      id: "CH02-A06-PLAN",
      areaId: "CH02-A06",
      next: "CH02-A07-PLAN",
      steps: [
        walk("CH02-A06-R01"), { kind: "combat", encounterId: "CH02-ENC-CORRIDOR", eventId: "CH02-E012", deviceStand: { x: 224, y: 264 } },
        walk("CH02-A06-R02"), turn("CH02-A06-BOARD", 1),
        walk("CH02-A06-R03"), turn("CH02-A06-GATE", 1),
        ...detour("CH02-A06-X01", "CH02-A06-DRIP", "CH02-E024"), ...detour("CH02-A06-X02", "CH02-A06-NOTES", "CH02-E025"), walk("CH02-A06-X03", { detour: true }),
        walk("CH02-A06-R04", { untilExit: "CH02-A06-EXIT-EAST" }),
      ],
    },
    {
      id: "CH02-A07-PLAN",
      areaId: "CH02-A07",
      next: "CH02-A08-PLAN",
      steps: [
        walk("CH02-A07-R01"), turn("CH02-A07-WHEEL-WEST", 0),
        walk("CH02-A07-R02"), turn("CH02-A07-WHEEL-EAST", 2),
        walk("CH02-A07-R03"), act("CH02-A07-CRANK", "CH02-E014"),
        ...detour("CH02-A07-X01", "CH02-A07-LATCH", "CH02-E026"), walk("CH02-A07-X02", { detour: true }),
        walk("CH02-A07-R04", { untilExit: "CH02-A07-EXIT-EAST" }),
      ],
    },
    {
      id: "CH02-A08-PLAN",
      areaId: "CH02-A08",
      steps: [
        walk("CH02-A08-R01"),
        { kind: "combat", encounterId: "CH02-ENC-GATEKEEPER", eventId: "CH02-E015", deviceStand: { x: 398, y: 264 } },
        walk("CH02-A08-R04"),
        act("CH02-A08-RECORD", "CH02-E016"),
        walk("CH02-A08-R02"),
        act("CH02-A08-DEEP-WAY", "CH02-E017"),
        walk("CH02-A08-R03", { untilStage: "ch02_complete" }),
      ],
    },
  ],
};
