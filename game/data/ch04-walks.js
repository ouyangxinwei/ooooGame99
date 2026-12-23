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
const turn = (targetId, to) => ({ kind: "operate", targetId, to });
const act = (targetId, eventId) => ({ kind: "interact", targetId, eventId });
/** Only on the main route: a choice can be made once, so the full route makes the other one (0208). */
const mainOnly = (routeId, targetId, eventId) => [walk(routeId, { mainOnly: true }), { ...act(targetId, eventId), mainOnly: true }];
/** Only on the full route: a walk to something optional, and looking at it. */
const detour = (routeId, targetId, eventId) => [walk(routeId, { detour: true }), { ...act(targetId, eventId), detour: true }];
const checkpoint = (number, name, areaId, [x, y], facing, planId, more = {}) => ({ id: `CH04-CP${number}`, name, chapterId: "CH04", areaId, position: { x, y }, facing, planId, planStepIndex: 0, ...more, saveable: true });

export const CH04_WALKS = {
  checkpoints: [
    // Reached by going on from chapter 3, never by walking.
    checkpoint("01", "中央核心外围", "CH04-A01", [60, 300], "east", "CH04-A01-PLAN"),
    checkpoint("02", "修复团体营地", "CH04-A02", [50, 300], "east", "CH04-A02-PLAN", { trigger: { x: 44, y: 60, w: 12, h: 420 } }),
    checkpoint("03", "外围维护区", "CH04-A03", [50, 300], "east", "CH04-A03-PLAN", { trigger: { x: 44, y: 60, w: 12, h: 420 } }),
    checkpoint("04", "核心控制室", "CH04-A04", [50, 300], "east", "CH04-A04-PLAN", { trigger: { x: 44, y: 60, w: 12, h: 420 } }),
    checkpoint("05", "守护室前", "CH04-A05", [480, 66], "south", "CH04-A05-PLAN", { trigger: { x: 440, y: 60, w: 80, h: 12 } }),
    // Coming back once the guardian has stopped.
    checkpoint("06", "回到控制室", "CH04-A04", [480, 436], "north", "CH04-A04-RETURN-PLAN", { requiresFlags: ["ch04_guardian_stopped"], trigger: { x: 380, y: 430, w: 200, h: 12 } }),
    checkpoint("07", "停下启动后", "CH04-A04", [530, 326], "north", "CH04-A04-RETURN-PLAN", { planStepIndex: 12, requiresFlags: ["ch04_after_talked"], trigger: { x: 490, y: 270, w: 96, h: 72 } }),
    // The last one: what is decided after it is never saved.
    checkpoint("08", "源流汇合之地", "CH04-A06", [50, 360], "east", "CH04-A06-PLAN", { trigger: { x: 44, y: 320, w: 12, h: 80 } }),
  ],
  routes: [
    route("CH04-A01-R01", "CH04-A01", "CH04-A01-WALL", "刻满记号的石壁", [[60, 300], [350, 300]]),
    route("CH04-A01-R02", "CH04-A01", "CH04-A01-WALL", "刻满记号的石壁", [[300, 300], [250, 172]]),
    route("CH04-A01-R03", "CH04-A01", "CH04-A01-EXIT-EAST", "修复团体营地", [[300, 300], [946, 300]]),
    route("CH04-A02-R01", "CH04-A02", "CH04-A02-WAITING", "等水的人", [[50, 300], [516, 280]]),
    route("CH04-A02-X01", "CH04-A02", "CH04-A02-REPAIRER", "修复团体的人", [[680, 280]]),
    route("CH04-A02-X02", "CH04-A02", "CH04-A02-MERCHANT", "换货的人", [[516, 300], [330, 366]]),
    route("CH04-A02-X03", "CH04-A02", "CH04-A02-LETTER", "伊芙的信", [[396, 382]]),
    route("CH04-A02-R02", "CH04-A02", "CH04-A02-EXIT-EAST", "外围维护区", [[600, 300], [946, 300]]),
    route("CH04-A03-R01", "CH04-A03", "CH04-A03-VALVE", "阀门", [[50, 300], [110, 330]]),
    route("CH04-A03-R02", "CH04-A03", "CH04-A03-PRESSURE", "压力调节器", [[560, 300], [574, 108]]),
    route("CH04-A03-R03", "CH04-A03", "CH04-A03-BYPASS", "旁路石槽", [[620, 166], [676, 172]]),
    route("CH04-A03-R04", "CH04-A03", "CH04-A03-GATE", "分水闸", [[632, 196]]),
    route("CH04-A03-R05", "CH04-A03", "CH04-A03-LOCK", "安全锁", [[840, 262], [848, 256]]),
    route("CH04-A03-X01", "CH04-A03", "CH04-A03-VAYNE", "维恩", [[780, 262]]),
    route("CH04-A03-X02", "CH04-A03", "CH04-A03-SOUND", "有水声的墙", [[840, 262], [840, 200], [870, 190]]),
    route("CH04-A03-X03", "CH04-A03", "CH04-A03-GAUGE", "水位管", [[870, 128]]),
    route("CH04-A03-X04", "CH04-A03", "CH04-A03-BENCH", "维护者工作台", [[870, 210], [620, 230], [360, 230], [346, 126]]),
    route("CH04-A03-R06", "CH04-A03", "CH04-A03-EXIT-EAST", "核心控制室", [[848, 300], [946, 300]]),
    route("CH04-A04-R01", "CH04-A04", "CH04-A04-CONSOLE", "控制台", [[50, 300], [460, 330], [480, 322]]),
    route("CH04-A04-X01", "CH04-A04", "CH04-A04-RECORD", "瑟恩的修复记录", [[300, 340], [172, 396]]),
    route("CH04-A04-R02", "CH04-A04", "CH04-A04-EXIT-SOUTH", "守护室", [[480, 360], [480, 526]]),
    route("CH04-A05-R01", "CH04-A05", "CH04-A05-VALVE", "指令石柱", [[480, 66], [480, 140]]),
    route("CH04-A05-X01", "CH04-A05", "CH04-A05-SIDE-DOOR", "守卫的侧门", [[250, 310], [108, 310]]),
    route("CH04-A05-R02", "CH04-A05", "CH04-A05-EXIT-NORTH", "核心控制室", [[480, 200], [480, 10]]),
    route("CH04-A04-R03", "CH04-A04", "CH04-A04-THERON", "瑟恩", [[480, 436], [530, 326]]),
    route("CH04-A04-R04", "CH04-A04", "CH04-A04-SETTLEMENT", "聚落的闸门", [[360, 330], [300, 190]]),
    route("CH04-A04-R05", "CH04-A04", "CH04-A04-FARM", "农地的闸门", [[340, 100], [456, 92]]),
    route("CH04-A04-R09", "CH04-A04", "CH04-A04-CITY", "城市的闸门", [[610, 96], [640, 176]]),
    route("CH04-A04-R06", "CH04-A04", "CH04-A04-RETURN", "回水闸", [[640, 246]]),
    route("CH04-A04-R07", "CH04-A04", "CH04-A04-THERON-AFTER", "瑟恩", [[620, 330], [530, 326]]),
    route("CH04-A04-R08", "CH04-A04", "CH04-A04-EXIT-EAST", "源流汇合之地", [[530, 326], [860, 300], [950, 300]]),
    route("CH04-A06-R01", "CH04-A06", "CH04-A06-VAYNE", "维恩", [[50, 360], [450, 360]]),
    route("CH04-A06-X01", "CH04-A06", "CH04-A06-STEPS", "旧台阶", [[340, 360], [326, 304]]),
    route("CH04-A06-R02", "CH04-A06", "CH04-A06-APART-READ", "“各地自守”石台", [[340, 360], [760, 360], [760, 300]]),
    route("CH04-A06-R03", "CH04-A06", "CH04-A06-LINK-READ", "“分散连接”石台", [[760, 360], [200, 360], [200, 300]]),
    route("CH04-A06-R04", "CH04-A06", "CH04-A06-LINK", "“分散连接”石台", [[200, 300]]),
    route("CH04-A06-X02", "CH04-A06", "CH04-A06-APART", "“各地自守”石台", [[200, 360], [760, 360], [760, 300]]),
    route("CH04-A07-R01", "CH04-A07", "CH04-A07-EVE", "古树广场", [[822, 160], [785, 160], [785, 205], [712, 205], [712, 326]]),
    route("CH04-A07-X01", "CH04-A07", "CH04-A07-LETTER", "维恩的信", [[640, 350], [470, 350]]),
    route("CH04-A07-X02", "CH04-A07", "CH04-A07-VILLAGER", "村民", [[414, 350]]),
    route("CH04-A07-X03", "CH04-A07", "CH04-A07-RESERVOIR", "蓄水池", [[414, 470], [466, 480]]),
    route("CH04-A07-X04", "CH04-A07", "CH04-A07-EVE", "古树广场", [[414, 470], [414, 350]]),
    route("CH04-A07-R02", "CH04-A07", "CH04-A07-EVE", "伊芙", [[568, 350]]),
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
      next: "CH04-A03-PLAN",
      steps: [
        walk("CH04-A02-R01"), act("CH04-A02-WAITING", "CH04-E004"),
        ...detour("CH04-A02-X01", "CH04-A02-REPAIRER", "CH04-E028"),
        ...detour("CH04-A02-X02", "CH04-A02-MERCHANT", "CH04-E027"),
        ...detour("CH04-A02-X03", "CH04-A02-LETTER", "CH04-E026"),
        walk("CH04-A02-R02", { untilExit: "CH04-A02-EXIT-EAST" }),
      ],
    },
    {
      id: "CH04-A03-PLAN",
      areaId: "CH04-A03",
      next: "CH04-A04-PLAN",
      steps: [
        walk("CH04-A03-R01"), { kind: "combat", encounterId: "CH04-ENC-UPKEEP", eventId: "CH04-E005", deviceStand: { x: 224, y: 350 } },
        walk("CH04-A03-R02"), turn("CH04-A03-PRESSURE", 1),
        walk("CH04-A03-R03"), turn("CH04-A03-BYPASS", 0),
        walk("CH04-A03-R04"), turn("CH04-A03-GATE", 1),
        ...detour("CH04-A03-X01", "CH04-A03-VAYNE", "CH04-E029"),
        ...detour("CH04-A03-X02", "CH04-A03-SOUND", "CH04-E023"),
        ...detour("CH04-A03-X03", "CH04-A03-GAUGE", "CH04-E024"),
        ...detour("CH04-A03-X04", "CH04-A03-BENCH", "CH04-E022"),
        walk("CH04-A03-R05"), act("CH04-A03-LOCK", "CH04-E007"),
        walk("CH04-A03-R06", { untilExit: "CH04-A03-EXIT-EAST" }),
      ],
    },
    {
      id: "CH04-A04-PLAN",
      areaId: "CH04-A04",
      next: "CH04-A05-PLAN",
      steps: [walk("CH04-A04-R01"), act("CH04-A04-CONSOLE", "CH04-E008"), ...detour("CH04-A04-X01", "CH04-A04-RECORD", "CH04-E030"), walk("CH04-A04-R02", { untilExit: "CH04-A04-EXIT-SOUTH" })],
    },
    {
      id: "CH04-A05-PLAN",
      areaId: "CH04-A05",
      next: "CH04-A04-RETURN-PLAN",
      steps: [walk("CH04-A05-R01"), { kind: "combat", encounterId: "CH04-ENC-CORE-GUARDIAN", eventId: "CH04-E009", deviceStand: { x: 274, y: 310 } }, ...detour("CH04-A05-X01", "CH04-A05-SIDE-DOOR", "CH04-E025"), walk("CH04-A05-R02", { untilExit: "CH04-A05-EXIT-NORTH" })],
    },
    {
      id: "CH04-A04-RETURN-PLAN",
      areaId: "CH04-A04",
      next: "CH04-A06-PLAN",
      startsWithFlags: ["ch04_guardian_stopped"],
      steps: [
        walk("CH04-A04-R03"), act("CH04-A04-THERON", "CH04-E010"),
        walk("CH04-A04-R04"), turn("CH04-A04-SETTLEMENT", 0),
        walk("CH04-A04-R05"), turn("CH04-A04-FARM", 0),
        // Open from the start; only someone who shut it finds it otherwise.
        walk("CH04-A04-R09"), turn("CH04-A04-CITY", 1),
        walk("CH04-A04-R06"), turn("CH04-A04-RETURN", 1),
        walk("CH04-A04-R07"), act("CH04-A04-THERON-AFTER", "CH04-E012"),
        walk("CH04-A04-R08", { untilExit: "CH04-A04-EXIT-EAST" }),
      ],
    },
    {
      id: "CH04-A06-PLAN",
      areaId: "CH04-A06",
      next: "CH04-A07-PLAN",
      steps: [
        walk("CH04-A06-R01"), act("CH04-A06-VAYNE", "CH04-E013"),
        ...detour("CH04-A06-X01", "CH04-A06-STEPS", "CH04-E031"),
        walk("CH04-A06-R02"), act("CH04-A06-APART-READ", "CH04-E015"),
        walk("CH04-A06-R03"), act("CH04-A06-LINK-READ", "CH04-E014"),
        ...mainOnly("CH04-A06-R04", "CH04-A06-LINK", "CH04-E016"),
        ...detour("CH04-A06-X02", "CH04-A06-APART", "CH04-E016"),
      ],
    },
    {
      id: "CH04-A07-PLAN",
      areaId: "CH04-A07",
      steps: [
        walk("CH04-A07-R01"),
        ...detour("CH04-A07-X01", "CH04-A07-LETTER", "CH04-E032"),
        ...detour("CH04-A07-X02", "CH04-A07-VILLAGER", "CH04-E033"),
        // The whole route has chosen the side with the basin.
        ...detour("CH04-A07-X03", "CH04-A07-RESERVOIR", "CH04-E036"),
        walk("CH04-A07-X04", { detour: true }),
        walk("CH04-A07-R02"), act("CH04-A07-EVE", "CH04-E017"),
      ],
    },
  ],
};
