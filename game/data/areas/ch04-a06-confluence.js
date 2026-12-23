/**
 * @module data/areas/ch04-a06-confluence
 * Responsibility: layout of chapter 4 area CH04-A06, the place where the waters meet.
 * Owns state: none (static content).
 * Public API: AREA_CH04_A06
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-04/chapter-04-master-v1.0.md sections 2 and 7. Drawn by the program
 * (render/ruins-layer, render/land-looks, render/confluence-looks) until there is a picture. Under the open sky three
 * waters run into a round pool and two leave it; there is no gate anywhere. West and east of it stands a stone table,
 * each with one way to go on. Once one is chosen the pool shows what comes of it.
 */
const LINK = "ch04_ending_link";
const APART = "ch04_ending_apart";
const LINK_READ = "ch04_link_desk_read";
const APART_READ = "ch04_apart_desk_read";
const look = (name, x, y, w, h, more = {}) => ({ kind: name, x, y, w, h, label: "", ...more });
const water = (x, y, w, h, flow) => look("water", x, y, w, h, { flow });
const rock = (id, x, y, w, h) => ({ id, kind: "cliff", x, y, w, h });
const tree = (id, x, y) => ({ id, kind: "tree", x, y, w: 46, h: 46 });

export const AREA_CH04_A06 = {
  id: "CH04-A06",
  order: "A06",
  name: "源流汇合之地",
  width: 960,
  height: 540,
  ground: "land",
  backdrop: "scene.confluence",
  mapRoad: [[0, 360], [760, 360], [760, 300]],
  decor: [
    look("road", 0, 346, 800, 28),
    look("road", 188, 290, 24, 60),
    look("road", 748, 290, 24, 60),
    // In from the west, the north and the east.
    look("channel", 0, 176, 372, 24),
    look("channel", 468, 0, 24, 130),
    look("channel", 588, 176, 372, 24),
    water(0, 182, 372, 12, "east"),
    water(474, 0, 12, 130, "south"),
    water(588, 182, 372, 12, "west"),
    // Out again to the south, under the road.
    look("channel", 384, 270, 24, 270),
    look("channel", 552, 270, 24, 270),
    water(390, 270, 12, 270, "south"),
    water(558, 270, 12, 270, "south"),
    look("walkway", 378, 344, 36, 32),
    look("walkway", 546, 344, 36, 32),
    look("wornSteps", 324, 74, 312, 236),
    look("meetingPool", 350, 100, 260, 184),
    // What the pool shows once it is decided.
    look("poolScenes", 350, 100, 260, 184, { linked: true, showWhenFlag: LINK, appearMs: 1200 }),
    look("poolScenes", 350, 100, 260, 184, { linked: false, showWhenFlag: APART, appearMs: 1200 }),
    { kind: "label", look: "none", x: 480, y: 98, w: 0, h: 0, label: "水潭" },
  ],
  waterways: {
    near: { x: 14, y: 60, w: 932, h: 420 },
    paths: [
      // What comes in goes once round the pool, and out again in two ways.
      { points: [[8, 188], [372, 188]], end: "flows" },
      { points: [[480, 6], [480, 120]], end: "flows" },
      { points: [[952, 188], [588, 188]], end: "flows" },
      { points: [[372, 188], [400, 134], [480, 116], [560, 134], [588, 188], [560, 240], [480, 262], [400, 240]], end: "swirls" },
      { points: [[396, 250], [396, 532]], end: "flows" },
      { points: [[564, 250], [564, 532]], end: "flows" },
    ],
  },
  obstacles: [
    rock("cliff-north-west", 0, 0, 440, 52),
    rock("cliff-north-east", 520, 0, 440, 52),
    rock("cliff-south-west", 0, 492, 360, 48),
    rock("cliff-south-middle", 424, 492, 112, 48),
    rock("cliff-south-east", 600, 492, 360, 48),
    rock("cliff-west-north", 0, 52, 14, 108),
    // Whoever comes in passes the checkpoint before anything else.
    rock("cliff-west-middle", 0, 214, 60, 106),
    rock("cliff-west-south", 0, 400, 60, 92),
    rock("cliff-east-north", 946, 52, 14, 108),
    rock("cliff-east-south", 946, 214, 14, 278),
    tree("tree-north-west", 70, 74),
    tree("tree-north-east", 844, 74),
    tree("tree-south-west", 250, 428),
    tree("tree-south-east", 680, 424),
    tree("tree-east", 862, 380),
    { id: "pool-middle", kind: "ruin", look: "none", x: 350, y: 146, w: 260, h: 92 },
    { id: "pool-inner", kind: "ruin", look: "none", x: 384, y: 116, w: 192, h: 152 },
    { id: "link-desk", kind: "ruin", look: "stoneTable", x: 156, y: 236, w: 88, h: 34, joined: true },
    { id: "apart-desk", kind: "ruin", look: "stoneTable", x: 716, y: 236, w: 88, h: 34, joined: false },
  ],
  markers: [
    { id: "CH04-A06-VAYNE", kind: "npc", x: 450, y: 334, label: "维恩", clothes: "scholar" },
    { id: "CH04-A06-THERON", kind: "npc", x: 520, y: 334, label: "瑟恩", clothes: "founder" },
    // Read once; from then on the same table asks.
    { id: "CH04-A06-LINK-READ", kind: "clue", x: 200, y: 280, label: "“分散连接”石台", labelBelow: true, hideWhenFlag: LINK_READ },
    { id: "CH04-A06-LINK", kind: "clue", x: 200, y: 280, label: "“分散连接”石台", labelBelow: true, showWhenFlag: LINK_READ },
    { id: "CH04-A06-APART-READ", kind: "clue", x: 760, y: 280, label: "“各地自守”石台", labelBelow: true, hideWhenFlag: APART_READ },
    { id: "CH04-A06-APART", kind: "clue", x: 760, y: 280, label: "“各地自守”石台", labelBelow: true, showWhenFlag: APART_READ },
    { id: "CH04-A06-STEPS", kind: "clue", x: 330, y: 284, label: "旧台阶" },
    { id: "CH04-A06-EXIT-WEST", kind: "exit", facing: "west", x: 16, y: 360, label: "核心控制室" },
  ],
  exits: [
    { id: "CH04-A06-EXIT-WEST", markerId: "CH04-A06-EXIT-WEST", trigger: { x: 0, y: 320, w: 16, h: 80 }, onReach: { transition: { areaId: "CH04-A04", position: { x: 934, y: 300 }, facing: "west" } } },
    {
      // Nobody walks there: once it is decided the story goes on in spring.
      id: "CH04-A06-HOME",
      afterEvent: "CH04-E016",
      onReach: { stage: "ch04_home", objectiveId: "CH04-OBJ-HOME", transition: { areaId: "CH04-A07", position: { x: 822, y: 46 }, facing: "south" } },
    },
  ],
};
