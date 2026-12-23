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
/** Only on the full route: a walk to something optional, and looking at it. */
const detour = (routeId, targetId, eventId) => [walk(routeId, { detour: true }), { ...act(targetId, eventId), detour: true }];
const turn = (targetId, to) => ({ kind: "operate", targetId, to });
const checkpoint = (number, name, areaId, [x, y], facing, planId, more = {}) => ({ id: `CH03-CP${number}`, name, chapterId: "CH03", areaId, position: { x, y }, facing, planId, planStepIndex: 0, ...more, saveable: true });

export const CH03_WALKS = {
  checkpoints: [
    // Reached by going on from chapter 2, never by walking.
    checkpoint("01", "输水主廊", "CH03-A01", [60, 280], "east", "CH03-A01-PLAN"),
    checkpoint("02", "分流维护站", "CH03-A02", [50, 438], "east", "CH03-A02-PLAN", { trigger: { x: 44, y: 0, w: 12, h: 540 } }),
    checkpoint("03", "失衡边缘", "CH03-A03", [50, 420], "east", "CH03-A03-PLAN", { trigger: { x: 44, y: 0, w: 12, h: 540 } }),
    checkpoint("04", "旧节点聚落", "CH03-A04", [50, 300], "east", "CH03-A04-PLAN", { trigger: { x: 44, y: 0, w: 12, h: 540 } }),
    checkpoint("05", "维护者记录区", "CH03-A05", [90, 50], "south", "CH03-A05-PLAN", { trigger: { x: 60, y: 44, w: 60, h: 12 } }),
    checkpoint("06", "双节点试验场", "CH03-A06", [90, 50], "south", "CH03-A06-PLAN", { trigger: { x: 60, y: 44, w: 60, h: 12 } }),
    checkpoint("07", "第二处节点前", "CH03-A07", [50, 300], "east", "CH03-A07-PLAN", { trigger: { x: 44, y: 60, w: 12, h: 436 } }),
    // Coming back once the second node turns.
    checkpoint("08", "回到试验场", "CH03-A06", [910, 300], "west", "CH03-A06-BALANCE-PLAN", { requiresFlags: ["ch03_node_two_open"], trigger: { x: 904, y: 64, w: 12, h: 406 } }),
    // As at the end of the chapters before: in the open way, before the last steps.
    checkpoint("09", "第三章完成", "CH03-A06", [480, 496], "south", "CH03-A06-BALANCE-PLAN", { planStepIndex: 16, requiresFlags: ["ch03_completed"], trigger: { x: 440, y: 490, w: 80, h: 12 } }),
  ],
  routes: [
    route("CH03-A01-R01", "CH03-A01", "CH03-A01-BRANCH", "封死的支路", [[60, 280], [312, 280], [312, 110]]),
    route("CH03-A01-R02", "CH03-A01", "CH03-A01-EXIT-EAST", "分流维护站", [[312, 280], [570, 280]]),
    route("CH03-A01-R03", "CH03-A01", "CH03-A01-EXIT-EAST", "分流维护站", [[860, 280], [946, 280]]),
    route("CH03-A02-R01", "CH03-A02", "CH03-A02-STONE-A", "石槽一", [[50, 438], [300, 438], [300, 220]]),
    route("CH03-A02-R02", "CH03-A02", "CH03-A02-STONE-B", "石槽二", [[288, 140]]),
    route("CH03-A02-R03", "CH03-A02", "CH03-A02-STONE-C", "石槽三", [[390, 170]]),
    route("CH03-A02-R04", "CH03-A02", "CH03-A02-STONE-D", "石槽四", [[390, 270]]),
    route("CH03-A02-R05", "CH03-A02", "CH03-A02-MAP", "分区图", [[500, 270], [500, 372], [791, 372], [791, 150]]),
    route("CH03-A02-X01", "CH03-A02", "CH03-A02-LOG", "封存的调节日志", [[791, 356], [706, 350]]),
    route("CH03-A02-X02", "CH03-A02", "CH03-A02-EXIT-EAST", "失衡边缘", [[791, 356]]),
    route("CH03-A02-R06", "CH03-A02", "CH03-A02-EXIT-EAST", "失衡边缘", [[791, 438], [946, 438]]),
    route("CH03-A03-R01", "CH03-A03", "CH03-A03-DRAWER", "取水的人", [[50, 420], [146, 420]]),
    route("CH03-A03-R02", "CH03-A03", "CH03-A03-DRAWER", "取水的人", [[300, 380], [245, 312]]),
    route("CH03-A03-R03", "CH03-A03", "CH03-A03-BOARD", "抽水口的挡板", [[452, 312], [452, 150]]),
    route("CH03-A03-R04", "CH03-A03", "CH03-A03-GATE", "分水闸", [[320, 150]]),
    route("CH03-A03-R05", "CH03-A03", "CH03-A03-GAUGE", "抽水口的刻度", [[530, 200]]),
    route("CH03-A03-X01", "CH03-A03", "CH03-A03-FIELD", "枯菜地的田垄", [[620, 345], [790, 345]]),
    route("CH03-A03-R06", "CH03-A03", "CH03-A03-EXIT-EAST", "旧节点聚落", [[790, 420], [946, 420]]),
    route("CH03-A04-R01", "CH03-A04", "CH03-A04-KEEPER", "照看节点的人", [[50, 300], [470, 300], [470, 246]]),
    route("CH03-A04-R02", "CH03-A04", "CH03-A04-STONES", "碎石", [[250, 240], [250, 198]]),
    route("CH03-A04-R03", "CH03-A04", "CH03-A04-SILT", "淤泥", [[416, 198]]),
    route("CH03-A04-R04", "CH03-A04", "CH03-A04-NODE", "旧节点", [[520, 206]]),
    route("CH03-A04-R05", "CH03-A04", "CH03-A04-THERON", "瑟恩", [[560, 228]]),
    route("CH03-A04-X01", "CH03-A04", "CH03-A04-TOOLS", "维护工具架", [[560, 300], [615, 306]]),
    route("CH03-A04-R06", "CH03-A04", "CH03-A04-EXIT-SOUTH", "维护者记录区", [[540, 330], [430, 330], [430, 530]]),
    route("CH03-A05-R01", "CH03-A05", "CH03-A05-ORDERS", "指令石板", [[90, 50], [90, 226], [285, 226]]),
    route("CH03-A05-R02", "CH03-A05", "CH03-A05-MODEL", "水路模型", [[420, 270], [420, 334], [510, 334]]),
    route("CH03-A05-X01", "CH03-A05", "CH03-A05-LIGHT", "透光的砖缝", [[600, 334], [720, 300], [790, 200]]),
    route("CH03-A05-X02", "CH03-A05", "CH03-A05-NOTES", "个人记录", [[786, 102]]),
    route("CH03-A05-X03", "CH03-A05", "CH03-A05-GATE", "隔离闸门", [[790, 200]]),
    route("CH03-A05-R03", "CH03-A05", "CH03-A05-GATE", "隔离闸门", [[720, 300], [840, 270]]),
    route("CH03-A05-R04", "CH03-A05", "CH03-A05-VAYNE", "维恩", [[686, 256]]),
    route("CH03-A05-R05", "CH03-A05", "CH03-A05-EXIT-SOUTH", "双节点试验场", [[800, 340], [800, 506]]),
    route("CH03-A06-R01", "CH03-A06", "CH03-A06-LINK", "连接石", [[90, 50], [90, 300], [170, 300]]),
    route("CH03-A06-R02", "CH03-A06", "CH03-A06-LINK", "连接石", [[480, 300], [480, 252]]),
    route("CH03-A06-R03", "CH03-A06", "CH03-A06-EXIT-EAST", "第二处节点", [[480, 300], [946, 300]]),
    route("CH03-A06-R04", "CH03-A06", "CH03-A06-VALVE-EAST", "农地一侧的阀门", [[910, 300], [660, 300], [660, 236]]),
    route("CH03-A06-R05", "CH03-A06", "CH03-A06-VALVE-WEST", "聚落一侧的阀门", [[300, 236]]),
    route("CH03-A06-R06", "CH03-A06", "CH03-A06-LINK-JOIN", "连接石", [[474, 252]]),
    route("CH03-A06-R07", "CH03-A06", "CH03-A06-VAYNE-WATER", "维恩", [[410, 256]]),
    route("CH03-A06-X01", "CH03-A06", "CH03-A06-LINK-SWITCH", "连接石", [[474, 252]]),
    route("CH03-A06-R08", "CH03-A06", "CH03-A06-THERON", "瑟恩", [[480, 300], [810, 380]]),
    route("CH03-A06-R09", "CH03-A06", "CH03-A06-CORE-DOOR", "通往核心外围的门", [[480, 450]]),
    route("CH03-A06-R10", "CH03-A06", "CH03-A06-EXIT-SOUTH", "通往核心外围的门", [[480, 496], [480, 524]]),
    route("CH03-A07-R01", "CH03-A07", "CH03-A07-NODE", "第二处节点", [[50, 300], [122, 300]]),
    route("CH03-A07-R02", "CH03-A07", "CH03-A07-NODE", "第二处节点", [[700, 300], [760, 282]]),
    route("CH03-A07-X01", "CH03-A07", "CH03-A07-LATCH", "田埂小门的门闩", [[770, 190], [900, 190], [908, 114]]),
    route("CH03-A07-X02", "CH03-A07", "CH03-A07-EXIT-WEST", "双节点试验场", [[900, 190], [770, 190]]),
    route("CH03-A07-R03", "CH03-A07", "CH03-A07-EXIT-WEST", "双节点试验场", [[740, 300], [10, 300]]),
  ],
  plans: [
    {
      id: "CH03-A01-PLAN",
      areaId: "CH03-A01",
      next: "CH03-A02-PLAN",
      steps: [walk("CH03-A01-R01"), act("CH03-A01-BRANCH", "CH03-E002"), walk("CH03-A01-R02"), { kind: "combat", encounterId: "CH03-ENC-GALLERY", eventId: "CH03-E003" }, walk("CH03-A01-R03", { untilExit: "CH03-A01-EXIT-EAST" })],
    },
    {
      id: "CH03-A02-PLAN",
      areaId: "CH03-A02",
      next: "CH03-A03-PLAN",
      steps: [
        walk("CH03-A02-R01"), turn("CH03-A02-STONE-A", 2),
        walk("CH03-A02-R02"), turn("CH03-A02-STONE-B", 1),
        walk("CH03-A02-R03"), turn("CH03-A02-STONE-C", 1),
        walk("CH03-A02-R04"), turn("CH03-A02-STONE-D", 1),
        walk("CH03-A02-R05"), act("CH03-A02-MAP", "CH03-E005"),
        ...detour("CH03-A02-X01", "CH03-A02-LOG", "CH03-E032"), walk("CH03-A02-X02", { detour: true }),
        walk("CH03-A02-R06", { untilExit: "CH03-A02-EXIT-EAST" }),
      ],
    },
    {
      id: "CH03-A03-PLAN",
      areaId: "CH03-A03",
      next: "CH03-A04-PLAN",
      steps: [
        walk("CH03-A03-R01"), { kind: "combat", encounterId: "CH03-ENC-EDGE", eventId: "CH03-E006" },
        walk("CH03-A03-R02"), act("CH03-A03-DRAWER", "CH03-E007"),
        walk("CH03-A03-R03"), turn("CH03-A03-BOARD", 1),
        walk("CH03-A03-R04"), turn("CH03-A03-GATE", 1),
        walk("CH03-A03-R05"), act("CH03-A03-GAUGE", "CH03-E009"),
        ...detour("CH03-A03-X01", "CH03-A03-FIELD", "CH03-E033"),
        walk("CH03-A03-R06", { untilExit: "CH03-A03-EXIT-EAST" }),
      ],
    },
    {
      id: "CH03-A04-PLAN",
      areaId: "CH03-A04",
      next: "CH03-A05-PLAN",
      steps: [
        walk("CH03-A04-R01"), act("CH03-A04-KEEPER", "CH03-E010"),
        walk("CH03-A04-R02"), act("CH03-A04-STONES", "CH03-E011"),
        walk("CH03-A04-R03"), act("CH03-A04-SILT", "CH03-E012"),
        walk("CH03-A04-R04"), act("CH03-A04-NODE", "CH03-E013"),
        walk("CH03-A04-R05"), act("CH03-A04-THERON", "CH03-E014"),
        ...detour("CH03-A04-X01", "CH03-A04-TOOLS", "CH03-E034"),
        walk("CH03-A04-R06", { untilExit: "CH03-A04-EXIT-SOUTH" }),
      ],
    },
    {
      id: "CH03-A05-PLAN",
      areaId: "CH03-A05",
      next: "CH03-A06-PLAN",
      steps: [
        walk("CH03-A05-R01"), act("CH03-A05-ORDERS", "CH03-E015"),
        walk("CH03-A05-R02"), act("CH03-A05-MODEL", "CH03-E016"),
        ...detour("CH03-A05-X01", "CH03-A05-LIGHT", "CH03-E035"), ...detour("CH03-A05-X02", "CH03-A05-NOTES", "CH03-E036"), walk("CH03-A05-X03", { detour: true }),
        walk("CH03-A05-R03"), act("CH03-A05-GATE", "CH03-E017"),
        walk("CH03-A05-R04"), act("CH03-A05-VAYNE", "CH03-E018"),
        walk("CH03-A05-R05", { untilExit: "CH03-A05-EXIT-SOUTH" }),
      ],
    },
    {
      id: "CH03-A06-PLAN",
      areaId: "CH03-A06",
      next: "CH03-A07-PLAN",
      steps: [walk("CH03-A06-R01"), { kind: "combat", encounterId: "CH03-ENC-PROVING", eventId: "CH03-E019" }, walk("CH03-A06-R02"), act("CH03-A06-LINK", "CH03-E020"), walk("CH03-A06-R03", { untilExit: "CH03-A06-EXIT-EAST" })],
    },
    {
      id: "CH03-A07-PLAN",
      areaId: "CH03-A07",
      next: "CH03-A06-BALANCE-PLAN",
      steps: [
        walk("CH03-A07-R01"), { kind: "combat", encounterId: "CH03-ENC-OVERFLOW", eventId: "CH03-E021" },
        walk("CH03-A07-R02"), act("CH03-A07-NODE", "CH03-E022"),
        ...detour("CH03-A07-X01", "CH03-A07-LATCH", "CH03-E037"), walk("CH03-A07-X02", { detour: true }),
        walk("CH03-A07-R03", { untilExit: "CH03-A07-EXIT-WEST" }),
      ],
    },
    {
      id: "CH03-A06-BALANCE-PLAN",
      areaId: "CH03-A06",
      startsWithFlags: ["ch03_proving_fight_done", "ch03_link_touched", "ch03_node_two_open"],
      steps: [
        walk("CH03-A06-R04"), turn("CH03-A06-VALVE-EAST", 2),
        walk("CH03-A06-R05"), turn("CH03-A06-VALVE-WEST", 2),
        walk("CH03-A06-R06"), act("CH03-A06-LINK-JOIN", "CH03-E024"),
        walk("CH03-A06-R07"), act("CH03-A06-VAYNE-WATER", "CH03-E025"),
        walk("CH03-A06-X01", { detour: true }), { ...turn("CH03-A06-LINK-SWITCH", 1), detour: true },
        walk("CH03-A06-X01", { detour: true }), { ...turn("CH03-A06-LINK-SWITCH", 0), detour: true },
        walk("CH03-A06-R08"), act("CH03-A06-THERON", "CH03-E026"),
        walk("CH03-A06-R09"), act("CH03-A06-CORE-DOOR", "CH03-E027"),
        walk("CH03-A06-R10", { untilStage: "ch03_complete" }),
      ],
    },
  ],
};
