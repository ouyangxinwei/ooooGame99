/**
 * @module data/areas/ch03-a07-second-node
 * Responsibility: layout of chapter 3 area CH03-A07, the farmland given up when its water began to rise and fall.
 * Owns state: none (static content).
 * Public API: AREA_CH03_A07
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-03/chapter-03-master-v1.0.md sections 2, 3, 4 and 6.3; the fight: combat design
 * section 5.4. Drawn by the program (render/land-looks, render/deep-looks, render/overflow-figure) until there is a
 * picture. One comes up from the proving ground in the west. The node stands in the east behind the fields; three pools
 * in the south show how its water is. The gate in the north leads straight back to the settlement.
 */
const STOPPED = "ch03_guardian_stopped";
const OPEN = "ch03_node_two_open";
const BALANCED = "ch03_nodes_balanced";
const LINKED = "ch03_linked";
const SHORTCUT = "ch03_shortcut_open";
const look = (name, x, y, w, h, more = {}) => ({ kind: name, x, y, w, h, label: "", ...more });
const solid = (id, kind, x, y, w, h, more = {}) => ({ id, kind, x, y, w, h, ...more });
const pool = (id, x) => solid(id, "ruin", x, 450, 90, 46, { look: "none" });

export const AREA_CH03_A07 = {
  id: "CH03-A07",
  order: "A07",
  name: "第二处节点",
  width: 960,
  height: 540,
  ground: "land",
  backdrop: "scene.second-node",
  mapRoad: [[0, 300], [864, 300], [864, 0]],
  decor: [
    look("road", 0, 288, 780, 24),
    look("road", 852, 0, 24, 100),
    ...[[180, 150], [460, 150], [180, 340], [460, 340]].map(([x, y]) => look("farmland", x, y, 220, 84)),
    look("channel", 0, 90, 842, 24),
    look("channel", 818, 114, 24, 122),
    look("channel", 818, 296, 24, 244),
    // Too much, too little, too much again; once the ring turns there is little, but it stays the same.
    look("surgeWater", 0, 97, 830, 10, { hideWhenFlag: OPEN }),
    look("surgeWater", 825, 97, 10, 139, { hideWhenFlag: OPEN }),
    look("water", 0, 100, 830, 4, { flow: "east", showWhenFlag: OPEN }),
    look("water", 828, 100, 4, 136, { flow: "south", showWhenFlag: OPEN }),
    look("water", 828, 296, 4, 244, { flow: "south", showWhenFlag: OPEN, appearFrom: "north", appearMs: 900 }),
    // Enough at last, once both valves in the proving ground are set.
    look("water", 0, 97, 830, 10, { flow: "east", showWhenFlag: BALANCED }),
    look("water", 825, 97, 10, 139, { flow: "south", showWhenFlag: BALANCED }),
    look("water", 825, 296, 10, 244, { flow: "south", showWhenFlag: BALANCED }),
    look("smallNode", 800, 236, 60, 60, { hideWhenFlag: OPEN }),
    look("smallNode", 800, 236, 60, 60, { showWhenFlag: OPEN, hideWhenFlag: BALANCED, turning: "halting" }),
    look("smallNode", 800, 236, 60, 60, { showWhenFlag: BALANCED, turning: true }),
    // A little green, which stays when the link is paused.
    look("sprouts", 700, 116, 110, 20, { points: [[704, 128], [722, 132], [748, 127], [770, 133], [796, 128]], showWhenFlag: LINKED }),
    look("sprouts", 460, 124, 220, 20, { points: [[470, 134], [512, 138], [560, 133], [604, 138], [660, 134]], showWhenFlag: LINKED }),
    look("sprouts", 774, 310, 40, 90, { points: [[780, 322], [800, 340], [786, 362], [802, 384]], showWhenFlag: LINKED }),
  ],
  // What the water does, seen from the side: as the guardian's form while it stands, then by the last of these flags.
  formPools: { places: [200, 400, 600].map((x) => ({ x, y: 450, w: 90, h: 46 })), after: [{ flag: STOPPED, state: "swelling" }, { flag: OPEN, state: "low" }, { flag: BALANCED, state: "full" }] },
  waterways: {
    near: { x: 20, y: 60, w: 920, h: 436 },
    paths: [
      { points: [[4, 102], [830, 102], [830, 232]], end: "swirls", strength: "uneven", hideWhenFlag: OPEN },
      { points: [[4, 102], [830, 102], [830, 536]], end: "flows", strength: "weak", showWhenFlag: OPEN, hideWhenFlag: BALANCED },
      { points: [[4, 102], [830, 102], [830, 536]], end: "flows", showWhenFlag: BALANCED },
    ],
  },
  obstacles: [
    solid("bank-west-north", "cliff", 0, 114, 20, 146),
    solid("bank-west-south", "cliff", 0, 340, 20, 200),
    solid("bank-north", "cliff", 0, 0, 836, 60),
    solid("bank-north-east", "cliff", 892, 0, 68, 60),
    solid("bank-east", "cliff", 940, 60, 20, 480),
    solid("bank-south", "cliff", 20, 496, 798, 44),
    solid("bank-south-east", "cliff", 842, 496, 98, 44),
    solid("outlet", "ruin", 818, 500, 24, 40, { look: "none" }),
    solid("inlet", "ruin", 0, 60, 14, 54, { look: "none" }),
    solid("node", "ruin", 800, 236, 60, 60, { look: "none" }),
    solid("field-gate", "gate", 836, 46, 56, 14, { openWhenFlag: SHORTCUT }),
    // Pools and reeds close the south of the fields without a gap.
    solid("reeds-a", "thicket", 130, 450, 70, 46),
    pool("pool-west", 200),
    solid("reeds-b", "thicket", 290, 450, 110, 46),
    pool("pool-middle", 400),
    solid("reeds-c", "thicket", 490, 450, 110, 46),
    pool("pool-east", 600),
    solid("reeds-d", "thicket", 690, 450, 60, 46),
  ],
  reservedSpaces: [{ id: "CH03-A07-ENCOUNTER-SPACE", x: 130, y: 60, w: 610, h: 390 }],
  markers: [
    { id: "CH03-A07-NODE", kind: "clue", x: 784, y: 266, label: "第二处节点" },
    // What is left of the guardian: beside the way, not on it.
    { id: "CH03-A07-PILE", kind: "guardian", figure: "overflow", x: 780, y: 410, label: "石堆", showWhenFlag: STOPPED },
    { id: "CH03-A07-LATCH", kind: "lever", x: 914, y: 84, label: "田埂小门的门闩", labelBelow: true },
    { id: "CH03-A07-EXIT-WEST", kind: "exit", facing: "west", x: 16, y: 300, label: "双节点试验场" },
    { id: "CH03-A07-EXIT-NORTH", kind: "exit", facing: "north", x: 864, y: 16, label: "旧节点聚落", labelBelow: true, showWhenFlag: SHORTCUT },
  ],
  exits: [
    { id: "CH03-A07-EXIT-WEST", markerId: "CH03-A07-EXIT-WEST", trigger: { x: 0, y: 260, w: 16, h: 80 }, onReach: { transition: { areaId: "CH03-A06", position: { x: 920, y: 300 }, facing: "west" } } },
    { id: "CH03-A07-EXIT-NORTH", markerId: "CH03-A07-EXIT-NORTH", trigger: { x: 836, y: 0, w: 56, h: 24 }, requiresFlags: [SHORTCUT], onReach: { transition: { areaId: "CH03-A04", position: { x: 900, y: 300 }, facing: "west" } } },
  ],
};
