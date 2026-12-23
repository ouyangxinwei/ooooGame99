/**
 * @module data/trial-puzzles
 * Responsibility: the place where the kinds of water puzzles are tried (0149): ?trial=puzzles, one room after another.
 * Owns state: none (static content).
 * Public API: TRIAL_PUZZLES
 * Depends on: none (how a puzzle is written: rules/puzzles)
 *
 * The puzzles are used in the game from chapter 2 on (puzzle design section 5); these rooms are not the design of any
 * place there. Every way out is open, so a room can also be left unsolved, except where the water itself is the way.
 *
 * Longer than 400 lines on purpose (standard 3.3): one list of rooms, read one by one.
 */
const SPLIT = "TRIAL-PUZZLE-SPLIT";
const JOIN = "TRIAL-PUZZLE-JOIN";
const WAYS = "TRIAL-PUZZLE-WAYS";
const PAIR = "TRIAL-PUZZLE-PAIR";
const LEVEL = "TRIAL-PUZZLE-LEVEL";
const FLOOR = { kind: "ruinfloor", x: 60, y: 130, w: 840, h: 330, label: "" };
const WAY = { look: "walkway", kind: "ruin", x: 0, y: 390, w: 960, h: 24, label: "" };

const water = (x, y, w, h, showWhenFlag, more = {}) => ({ kind: "water", x, y, w, h, label: "", ...(showWhenFlag ? { showWhenFlag } : {}), ...more });
const channel = (x, y, w, h) => ({ kind: "channel", x, y, w, h, label: "" });
const look = (name, x, y, w, h, more = {}) => ({ kind: "ruin", look: name, x, y, w, h, label: "", ...more });

/** The way out to the east, into the next room. */
const exitTo = (areaId, next, { stage, objectiveId }) => ({
  id: `${areaId}-EXIT`,
  markerId: `${areaId}-EXIT`,
  trigger: { x: 928, y: 382, w: 32, h: 40 },
  onReach: { stage, objectiveId, transition: { areaId: next, position: { x: 30, y: 402 }, facing: "east" } },
});
const exitMarker = (areaId, label) => ({ id: `${areaId}-EXIT`, kind: "exit", x: 944, y: 402, label });
const part = (areaId, name, x, y, lookName, label, more = {}) => ({ id: `${areaId}-${name}`, kind: "puzzle", look: lookName, x, y, label, ...more });
const device = (areaId, name, puzzleId, label, more) => ({ id: `${areaId}-${name}`, kind: "puzzle", name: label, areaId, markerId: `${areaId}-${name}`, interactRadius: 42, puzzleId, ...more });

export const TRIAL_PUZZLES = {
  config: {
    startCheckpointId: "TRIAL-PUZZLES-CP01",
    startObjectiveId: "TRIAL-PUZZLES-OBJ-SPLIT",
    // Learned by entering the room where it helps.
    perception: { learnedFlag: "trial_puzzle_can_perceive", showSteps: 180 },
  },
  areas: [
    {
      id: SPLIT,
      order: "试玩",
      name: "试玩谜题：分水",
      width: 960,
      height: 540,
      ground: "ruins",
      decor: [
        FLOOR,
        WAY,
        channel(468, 0, 24, 188),
        channel(150, 188, 660, 24),
        look("basin", 84, 166, 66, 68),
        look("basin", 810, 166, 66, 68),
        water(476, 0, 8, 192),
        // What the gate sends to each side, as far as the leak; what is left of it behind the leak.
        water(330, 198, 142, 4, "puzzle_split_left_share_1", { flow: "west" }),
        water(330, 196, 142, 8, "puzzle_split_left_share_2", { flow: "west" }),
        water(330, 194, 142, 12, "puzzle_split_left_share_3", { flow: "west" }),
        water(488, 198, 142, 4, "puzzle_split_right_share_1"),
        water(488, 196, 142, 8, "puzzle_split_right_share_2"),
        water(488, 194, 142, 12, "puzzle_split_right_share_3"),
        water(142, 198, 188, 4, "puzzle_split_left_net_1", { flow: "west" }),
        water(142, 196, 188, 8, "puzzle_split_left_net_2", { flow: "west" }),
        water(142, 194, 188, 12, "puzzle_split_left_net_3", { flow: "west" }),
        water(630, 198, 188, 4, "puzzle_split_right_net_1"),
        water(630, 196, 188, 8, "puzzle_split_right_net_2"),
        water(630, 194, 188, 12, "puzzle_split_right_net_3"),
        look("basinWater", 84, 166, 66, 68, { depth: 1, showWhenFlag: "puzzle_split_left_net_1" }),
        look("basinWater", 84, 166, 66, 68, { depth: 3, showWhenFlag: "puzzle_split_left_enough", appearMs: 500 }),
        look("basinWater", 810, 166, 66, 68, { depth: 1, showWhenFlag: "puzzle_split_right_net_1" }),
        look("basinWater", 810, 166, 66, 68, { depth: 3, showWhenFlag: "puzzle_split_right_enough", appearMs: 500 }),
        look("puddle", 304, 226, 52, 22, { showWhenFlag: "puzzle_split_left_leaks" }),
        look("puddle", 604, 226, 52, 22, { showWhenFlag: "puzzle_split_right_leaks" }),
        water(327, 206, 6, 26, "puzzle_split_left_leaks"),
        water(627, 206, 6, 26, "puzzle_split_right_leaks"),
        { kind: "sprouts", x: 84, y: 238, w: 66, h: 14, points: [[92, 248], [112, 250], [138, 247]], showWhenFlag: "puzzle_split_left_enough", appearMs: 900 },
        { kind: "sprouts", x: 810, y: 238, w: 66, h: 14, points: [[820, 248], [842, 250], [866, 247]], showWhenFlag: "puzzle_split_right_enough", appearMs: 900 },
        { kind: "label", x: 117, y: 140, w: 0, h: 0, label: "西边的水池" },
        { kind: "label", x: 843, y: 140, w: 0, h: 0, label: "东边的水池" },
      ],
      obstacles: [
        { id: "split-basin-west", kind: "ruin", look: "none", x: 84, y: 166, w: 66, h: 68 },
        { id: "split-basin-east", kind: "ruin", look: "none", x: 810, y: 166, w: 66, h: 68 },
      ],
      markers: [
        part(SPLIT, "GATE", 480, 200, "splitter", "分水闸"),
        part(SPLIT, "BOARD-WEST", 330, 214, "board", "西边的挡板"),
        part(SPLIT, "BOARD-EAST", 630, 214, "board", "东边的挡板"),
        part(SPLIT, "RESET", 480, 330, "reset", "复位石盘"),
        exitMarker(SPLIT, "下一间"),
      ],
      exits: [exitTo(SPLIT, JOIN, { stage: "puzzle_join", objectiveId: "TRIAL-PUZZLES-OBJ-JOIN" })],
    },
    {
      id: JOIN,
      order: "试玩",
      name: "试玩谜题：断渠拼接",
      width: 960,
      height: 540,
      ground: "ruins",
      decor: [
        FLOOR,
        WAY,
        channel(0, 168, 372, 24),
        channel(428, 168, 64, 24),
        channel(388, 208, 24, 64),
        channel(508, 208, 24, 64),
        channel(428, 288, 64, 24),
        channel(548, 288, 262, 24),
        // What the old water has left where it used to run.
        look("oldwater", 384, 208, 32, 64),
        look("oldwater", 428, 284, 64, 32),
        look("oldwater", 548, 284, 262, 32),
        look("basin", 810, 266, 66, 68),
        water(0, 176, 372, 8),
        water(396, 208, 8, 64, "puzzle_join_a_down"),
        water(428, 296, 64, 8, "puzzle_join_c_on"),
        water(548, 296, 262, 8, "puzzle_join_solved", { appearFrom: "west", appearMs: 900 }),
        look("puddle", 374, 128, 52, 22, { showWhenFlag: "puzzle_join_a_up" }),
        look("puddle", 318, 289, 52, 22, { showWhenFlag: "puzzle_join_c_back" }),
        look("basinWater", 810, 266, 66, 68, { depth: 3, showWhenFlag: "puzzle_join_solved", appearMs: 500, appearDelayMs: 900 }),
        { kind: "sprouts", x: 810, y: 338, w: 66, h: 14, points: [[820, 348], [842, 350], [866, 347]], showWhenFlag: "puzzle_join_solved", appearMs: 900, appearDelayMs: 1300 },
        { kind: "label", x: 843, y: 238, w: 0, h: 0, label: "干掉的水池" },
      ],
      obstacles: [
        ...[["a", 372, 152], ["b", 492, 152], ["c", 372, 272], ["d", 492, 272]].map(([name, x, y]) => ({ id: `join-stone-${name}`, kind: "ruin", look: "none", x, y, w: 56, h: 56 })),
        { id: "join-basin", kind: "ruin", look: "none", x: 810, y: 266, w: 66, h: 68 },
      ],
      markers: [
        part(JOIN, "A", 400, 180, "elbow", "石槽一", { wetWhenFlag: "puzzle_join_a_wet" }),
        part(JOIN, "B", 520, 180, "elbow", "石槽二"),
        part(JOIN, "C", 400, 300, "elbow", "石槽三", { wetWhenFlag: "puzzle_join_c_wet" }),
        part(JOIN, "D", 520, 300, "straight", "石槽四", { wetWhenFlag: "puzzle_join_solved" }),
        part(JOIN, "RESET", 660, 230, "reset", "复位石盘"),
        exitMarker(JOIN, "下一间"),
      ],
      exits: [exitTo(JOIN, WAYS, { stage: "puzzle_ways", objectiveId: "TRIAL-PUZZLES-OBJ-WAYS" })],
    },
    {
      id: WAYS,
      order: "试玩",
      name: "试玩谜题：找真水路",
      width: 960,
      height: 540,
      ground: "ruins",
      decor: [
        FLOOR,
        WAY,
        ...[250, 480, 710].map((x) => channel(x - 12, 0, 24, 320)),
        channel(238, 318, 572, 24),
        // Up there the old ways are covered: from here nobody sees whether anything still runs in them.
        ...[250, 480, 710].map((x) => look("cover", x - 16, 0, 32, 196)),
        // The west way: fallen in, dry dust below. The middle one: an old stain, but nothing grows and nothing drips.
        look("rock", 238, 262, 24, 34),
        look("dust", 232, 236, 36, 80),
        look("oldwater", 464, 236, 32, 80),
        look("dust", 468, 250, 24, 60),
        // The east way: damp stones, a drop now and then, green at the edge.
        look("damp", 690, 206, 40, 70),
        water(708, 232, 3, 18, undefined, { hideWhenFlag: "puzzle_ways_open" }),
        look("puddle", 698, 252, 24, 10, { hideWhenFlag: "puzzle_ways_open" }),
        { kind: "sprouts", x: 684, y: 236, w: 52, h: 40, points: [[688, 244], [690, 262], [732, 250], [730, 270]] },
        look("basin", 810, 296, 66, 68),
        water(706, 196, 8, 130, "puzzle_ways_open", { appearFrom: "north", appearMs: 500 }),
        water(706, 326, 104, 8, "puzzle_ways_open", { appearFrom: "west", appearMs: 500, appearDelayMs: 500 }),
        look("basinWater", 810, 296, 66, 68, { depth: 3, showWhenFlag: "puzzle_ways_open", appearMs: 500, appearDelayMs: 1000 }),
        { kind: "label", x: 843, y: 268, w: 0, h: 0, label: "干掉的水池" },
      ],
      waterways: {
        near: { x: 0, y: 0, w: 960, h: 540 },
        paths: [
          { points: [[250, 4], [250, 120]], end: "broken" },
          { points: [[480, 4], [480, 196]], end: "still" },
          { points: [[710, 4], [710, 204]], end: "flows", hideWhenFlag: "puzzle_ways_open" },
          { points: [[710, 4], [710, 330], [808, 330]], end: "flows", showWhenFlag: "puzzle_ways_open" },
        ],
      },
      obstacles: [{ id: "ways-basin", kind: "ruin", look: "none", x: 810, y: 296, w: 66, h: 68 }],
      markers: [
        part(WAYS, "WEST", 250, 216, "sluice", "西边的闸门"),
        part(WAYS, "MIDDLE", 480, 216, "sluice", "中间的闸门"),
        part(WAYS, "EAST", 710, 216, "sluice", "东边的闸门"),
        exitMarker(WAYS, "下一间"),
      ],
      exits: [exitTo(WAYS, PAIR, { stage: "puzzle_pair", objectiveId: "TRIAL-PUZZLES-OBJ-PAIR" })],
    },
    {
      id: PAIR,
      order: "试玩",
      name: "试玩谜题：双节点平衡",
      width: 960,
      height: 540,
      ground: "ruins",
      decor: [
        FLOOR,
        WAY,
        channel(468, 0, 24, 188),
        channel(150, 188, 660, 24),
        look("basin", 84, 166, 66, 68),
        look("basin", 810, 166, 66, 68),
        water(476, 0, 8, 200),
        // How much arrives at each node: what its valve lets through, less what the other one takes.
        ...["low", "right", "over"].flatMap((name, index) => [
          water(142, 198 - index * 2, 338, 4 + index * 4, `puzzle_pair_west_${name}`, { flow: "west" }),
          water(480, 198 - index * 2, 338, 4 + index * 4, `puzzle_pair_east_${name}`),
        ]),
        ...[["west", 84], ["east", 810]].flatMap(([side, x]) => [
          ...["low", "right", "over"].map((name, index) => look("basinWater", x, 166, 66, 68, { depth: index + 2, showWhenFlag: `puzzle_pair_${side}_${name}`, appearMs: 400 })),
          look("puddle", x + 4, 236, 58, 18, { showWhenFlag: `puzzle_pair_${side}_over` }),
          look("nodeLight", x + 23, 140, 20, 20, { hideWhenFlag: `puzzle_pair_${side}_right` }),
          look("nodeLight", x + 23, 140, 20, 20, { lit: true, showWhenFlag: `puzzle_pair_${side}_right` }),
        ]),
        look("linkStone", 440, 262, 80, 34, { hideWhenFlag: "puzzle_pair_solved" }),
        look("linkStone", 440, 262, 80, 34, { lit: true, showWhenFlag: "puzzle_pair_solved" }),
        { kind: "label", x: 117, y: 112, w: 0, h: 0, label: "西边的节点" },
        { kind: "label", x: 843, y: 112, w: 0, h: 0, label: "东边的节点" },
        { kind: "label", x: 480, y: 294, w: 0, h: 0, label: "连接石" },
      ],
      obstacles: [
        { id: "pair-basin-west", kind: "ruin", look: "none", x: 84, y: 166, w: 66, h: 68 },
        { id: "pair-basin-east", kind: "ruin", look: "none", x: 810, y: 166, w: 66, h: 68 },
        { id: "pair-link", kind: "ruin", look: "none", x: 440, y: 262, w: 80, h: 34 },
      ],
      markers: [
        part(PAIR, "VALVE-WEST", 290, 232, "valve", "西边的阀门"),
        part(PAIR, "VALVE-EAST", 670, 232, "valve", "东边的阀门"),
        part(PAIR, "RESET", 580, 330, "reset", "复位石盘"),
        exitMarker(PAIR, "下一间"),
      ],
      exits: [exitTo(PAIR, LEVEL, { stage: "puzzle_level", objectiveId: "TRIAL-PUZZLES-OBJ-LEVEL" })],
    },
    {
      id: LEVEL,
      order: "试玩",
      name: "试玩谜题：水位",
      width: 960,
      height: 540,
      ground: "ruins",
      decor: [
        { kind: "ruinfloor", x: 0, y: 60, w: 300, h: 420, label: "" },
        { kind: "ruinfloor", x: 440, y: 60, w: 160, h: 420, label: "" },
        { kind: "ruinfloor", x: 740, y: 60, w: 220, h: 420, label: "" },
        { ...WAY, w: 300 },
        look("pool", 300, 60, 140, 420),
        look("pool", 600, 60, 140, 420),
        // The way through the first pool lies on its floor; the planks in the second float.
        look("walkway", 300, 300, 140, 40),
        look("poolWater", 300, 60, 140, 420, { depth: 1, lane: [300, 40], showWhenFlag: "puzzle_level_low" }),
        look("poolWater", 300, 60, 140, 420, { depth: 2, showWhenFlag: "puzzle_level_mid" }),
        look("poolWater", 300, 60, 140, 420, { depth: 3, showWhenFlag: "puzzle_level_high" }),
        look("planksDown", 600, 200, 140, 40, { hideWhenFlag: "puzzle_level_high" }),
        look("poolWater", 600, 60, 140, 420, { depth: 1, showWhenFlag: "puzzle_level_low" }),
        look("poolWater", 600, 60, 140, 420, { depth: 2, showWhenFlag: "puzzle_level_mid" }),
        look("poolWater", 600, 60, 140, 420, { depth: 3, showWhenFlag: "puzzle_level_high" }),
        look("planks", 600, 200, 140, 40, { showWhenFlag: "puzzle_level_high", appearMs: 400 }),
        look("stairs", 284, 300, 16, 40),
        look("stairs", 440, 300, 16, 40),
        look("landing", 588, 200, 12, 40),
        look("landing", 740, 200, 12, 40),
      ],
      obstacles: [
        { id: "level-wall-north", kind: "ruin", x: 0, y: 46, w: 960, h: 14 },
        { id: "level-wall-south", kind: "ruin", x: 0, y: 480, w: 960, h: 14 },
        { id: "level-pool-west-north", kind: "ruin", look: "none", x: 300, y: 60, w: 140, h: 240 },
        { id: "level-pool-west-south", kind: "ruin", look: "none", x: 300, y: 340, w: 140, h: 140 },
        { id: "level-pool-west-way", kind: "ruin", look: "none", x: 300, y: 300, w: 140, h: 40, openWhenFlag: "puzzle_level_low" },
        { id: "level-pool-east-north", kind: "ruin", look: "none", x: 600, y: 60, w: 140, h: 140 },
        { id: "level-pool-east-south", kind: "ruin", look: "none", x: 600, y: 240, w: 140, h: 240 },
        { id: "level-pool-east-way", kind: "ruin", look: "none", x: 600, y: 200, w: 140, h: 40, openWhenFlag: "puzzle_level_high" },
      ],
      markers: [
        part(LEVEL, "WHEEL-WEST", 270, 356, "wheel", "西岸水轮"),
        part(LEVEL, "WHEEL-EAST", 470, 356, "wheel", "对岸水轮"),
        part(LEVEL, "RESET", 170, 250, "reset", "复位石盘"),
        { id: `${LEVEL}-OUTLET`, kind: "lever", x: 850, y: 220, label: "出水口" },
      ],
      exits: [],
    },
  ],
  // Design puzzle-design section 2.1.
  puzzleHints: [
    {
      id: "hints.trial-split",
      areaId: SPLIT,
      eventId: "TRIAL-PUZZLES-E-SPLIT",
      markerIds: [`${SPLIT}-GATE`, `${SPLIT}-BOARD-WEST`, `${SPLIT}-BOARD-EAST`],
      lines: ["看看两边的水池，水是不是都留住了。", "水只有这么多，漏掉的水不会进水池。", "先把漏水的地方堵上，再调分水闸。"],
    },
    {
      id: "hints.trial-join",
      areaId: JOIN,
      eventId: "TRIAL-PUZZLES-E-JOIN",
      markerIds: [`${JOIN}-A`, `${JOIN}-B`, `${JOIN}-C`, `${JOIN}-D`],
      lines: ["看看水停在哪一块石槽。", "相邻两块石槽的开口要对上，水才会过去。", "从有水的那一块开始，一块一块往下接。"],
    },
    {
      id: "hints.trial-ways",
      areaId: WAYS,
      eventId: "TRIAL-PUZZLES-E-WAYS",
      markerIds: [`${WAYS}-WEST`, `${WAYS}-MIDDLE`, `${WAYS}-EAST`],
      lines: ["比一比三条水路旁边的地面。", "还通着的水路，旁边会留下潮湿的痕迹。", "找到又湿又有绿芽的那一边。"],
    },
    {
      id: "hints.trial-pair",
      areaId: PAIR,
      eventId: "TRIAL-PUZZLES-E-PAIR",
      markerIds: [`${PAIR}-VALVE-WEST`, `${PAIR}-VALVE-EAST`],
      lines: ["调一处时，看看另一处的水。", "两处用的是同一股水，一处多了，另一处就少。", "先让缺水的那一处多一点，再回头看另一处。"],
    },
    {
      id: "hints.trial-level",
      areaId: LEVEL,
      eventId: "TRIAL-PUZZLES-E-LEVEL",
      markerIds: [`${LEVEL}-WHEEL-WEST`, `${LEVEL}-WHEEL-EAST`],
      lines: ["看看墙上的水痕和浮板。", "水高时浮板能走，水低时露出下面的路。", "先降低水位，找到对岸的水轮。"],
    },
  ],
  puzzles: [
    {
      id: "puzzle.trial-split",
      areaId: SPLIT,
      eventId: "TRIAL-PUZZLES-E-SPLIT",
      solvedWhen: "puzzle_split_solved",
      // Four shares of water: the gate gives the west 1, 2 or 3 and the rest to the east; each open leak loses one.
      parts: { gate: { positions: 3, start: 0 }, west: { positions: 2, start: 0 }, east: { positions: 2, start: 0 } },
      flags: [
        ...[0, 1, 2].map((gate) => ({ id: `puzzle_split_left_share_${1 + gate}`, when: [{ at: { gate: [gate] } }] })),
        ...[0, 1, 2].map((gate) => ({ id: `puzzle_split_right_share_${3 - gate}`, when: [{ at: { gate: [gate] } }] })),
        ...[1, 2, 3].map((left) => ({ id: `puzzle_split_left_net_${left}`, when: [{ sum: { gate: 1, west: 1 }, min: left, max: left }] })),
        ...[1, 2, 3].map((left) => ({ id: `puzzle_split_right_net_${left}`, when: [{ sum: { gate: -1, east: 1 }, plus: 2, min: left, max: left }] })),
        { id: "puzzle_split_left_leaks", when: [{ at: { west: [0] } }] },
        { id: "puzzle_split_right_leaks", when: [{ at: { east: [0] } }] },
        { id: "puzzle_split_left_enough", when: [{ sum: { gate: 1, west: 1 }, min: 2 }] },
        { id: "puzzle_split_right_enough", when: [{ sum: { gate: -1, east: 1 }, plus: 2, min: 2 }] },
        { id: "puzzle_split_solved", when: [{ flags: ["puzzle_split_left_enough", "puzzle_split_right_enough"] }] },
      ],
    },
    {
      id: "puzzle.trial-join",
      areaId: JOIN,
      eventId: "TRIAL-PUZZLES-E-JOIN",
      solvedWhen: "puzzle_join_solved",
      // An elbow opens to north and east at 0 and turns on clockwise; the straight one lies north-south at 0.
      // The water comes from the west into a; stone b belongs to no way that reaches the basin.
      parts: { a: { positions: 4, start: 0 }, b: { positions: 4, start: 1 }, c: { positions: 4, start: 2 }, d: { positions: 2, start: 0 } },
      flags: [
        { id: "puzzle_join_a_wet", when: [{ at: { a: [2, 3] } }] },
        { id: "puzzle_join_a_down", when: [{ at: { a: [2] } }] },
        { id: "puzzle_join_a_up", when: [{ at: { a: [3] } }] },
        { id: "puzzle_join_c_wet", when: [{ flags: ["puzzle_join_a_down"], at: { c: [0, 3] } }] },
        { id: "puzzle_join_c_on", when: [{ flags: ["puzzle_join_a_down"], at: { c: [0] } }] },
        { id: "puzzle_join_c_back", when: [{ flags: ["puzzle_join_a_down"], at: { c: [3] } }] },
        { id: "puzzle_join_solved", when: [{ flags: ["puzzle_join_c_on"], at: { d: [1] } }] },
      ],
    },
    {
      id: "puzzle.trial-ways",
      areaId: WAYS,
      eventId: "TRIAL-PUZZLES-E-WAYS",
      solvedWhen: "puzzle_ways_open",
      parts: { west: { positions: 2, start: 0, fallsBack: true }, middle: { positions: 2, start: 0, fallsBack: true }, east: { positions: 2, start: 0 } },
      flags: [{ id: "puzzle_ways_open", when: [{ at: { east: [1] } }] }],
    },
    {
      id: "puzzle.trial-pair",
      areaId: PAIR,
      eventId: "TRIAL-PUZZLES-E-PAIR",
      solvedWhen: "puzzle_pair_solved",
      // Each valve gives its own node two parts and takes one from the other; both need exactly two.
      parts: { west: { positions: 4, start: 1 }, east: { positions: 4, start: 0 } },
      flags: [
        ...[["west", { west: 2, east: -1 }], ["east", { east: 2, west: -1 }]].flatMap(([side, sum]) => [
          { id: `puzzle_pair_${side}_empty`, when: [{ sum, max: 0 }] },
          { id: `puzzle_pair_${side}_low`, when: [{ sum, min: 1, max: 1 }] },
          { id: `puzzle_pair_${side}_right`, when: [{ sum, min: 2, max: 2 }] },
          { id: `puzzle_pair_${side}_over`, when: [{ sum, min: 3 }] },
        ]),
        { id: "puzzle_pair_solved", when: [{ flags: ["puzzle_pair_west_right", "puzzle_pair_east_right"] }] },
      ],
    },
    {
      id: "puzzle.trial-level",
      areaId: LEVEL,
      // Done by reaching the outlet; the wheels go on working, so that the player can walk back.
      eventId: "TRIAL-PUZZLES-E-LEVEL",
      keepsMoving: true,
      parts: { level: { positions: 3, start: 1 } },
      flags: ["low", "mid", "high"].map((name, level) => ({ id: `puzzle_level_${name}`, when: [{ at: { level: [level] } }] })),
    },
  ],
  interactables: [
    device(SPLIT, "GATE", "puzzle.trial-split", "分水闸", { partId: "gate" }),
    device(SPLIT, "BOARD-WEST", "puzzle.trial-split", "西边的挡板", { partId: "west" }),
    device(SPLIT, "BOARD-EAST", "puzzle.trial-split", "东边的挡板", { partId: "east" }),
    device(SPLIT, "RESET", "puzzle.trial-split", "复位石盘"),
    ...["A", "B", "C", "D"].map((name) => device(JOIN, name, "puzzle.trial-join", `石槽${"一二三四"["ABCD".indexOf(name)]}`, { partId: name.toLowerCase(), interactRadius: 54 })),
    device(JOIN, "RESET", "puzzle.trial-join", "复位石盘"),
    // No reset here: a wrong gate falls back by itself.
    device(WAYS, "WEST", "puzzle.trial-ways", "西边的闸门", { partId: "west" }),
    device(WAYS, "MIDDLE", "puzzle.trial-ways", "中间的闸门", { partId: "middle" }),
    device(WAYS, "EAST", "puzzle.trial-ways", "东边的闸门", { partId: "east" }),
    device(PAIR, "VALVE-WEST", "puzzle.trial-pair", "西边的阀门", { partId: "west" }),
    device(PAIR, "VALVE-EAST", "puzzle.trial-pair", "东边的阀门", { partId: "east" }),
    device(PAIR, "RESET", "puzzle.trial-pair", "复位石盘"),
    // The west wheel only lowers the water and lets it come back; the other one can also fill the pools.
    device(LEVEL, "WHEEL-WEST", "puzzle.trial-level", "西岸水轮", { partId: "level", cycle: [1, 0] }),
    device(LEVEL, "WHEEL-EAST", "puzzle.trial-level", "对岸水轮", { partId: "level", cycle: [0, 2, 1] }),
    device(LEVEL, "RESET", "puzzle.trial-level", "复位石盘"),
    { id: `${LEVEL}-OUTLET`, kind: "mechanism", name: "出水口", areaId: LEVEL, markerId: `${LEVEL}-OUTLET`, interactRadius: 40, eventId: "TRIAL-PUZZLES-E-LEVEL" },
  ],
  flags: [
    ...["left", "right"].flatMap((side) => [1, 2, 3].flatMap((n) => [
      { id: `puzzle_split_${side}_share_${n}`, label: `分水：${side} 分到 ${n}` },
      { id: `puzzle_split_${side}_net_${n}`, label: `分水：${side} 剩下 ${n}` },
    ])),
    { id: "puzzle_split_left_leaks", label: "分水：西边漏水" },
    { id: "puzzle_split_right_leaks", label: "分水：东边漏水" },
    { id: "puzzle_split_left_enough", label: "分水：西边够用" },
    { id: "puzzle_split_right_enough", label: "分水：东边够用" },
    { id: "puzzle_split_solved", label: "分水：两边都够用" },
    { id: "puzzle_join_a_wet", label: "断渠：石槽一有水" },
    { id: "puzzle_join_a_down", label: "断渠：水从石槽一往南" },
    { id: "puzzle_join_a_up", label: "断渠：水从石槽一往北漏掉" },
    { id: "puzzle_join_c_wet", label: "断渠：石槽三有水" },
    { id: "puzzle_join_c_on", label: "断渠：水从石槽三往东" },
    { id: "puzzle_join_c_back", label: "断渠：水从石槽三往西漏掉" },
    { id: "puzzle_join_solved", label: "断渠：接通" },
    { id: "puzzle_ways_open", label: "真水路：打开" },
    ...["west", "east"].flatMap((side) => ["empty", "low", "right", "over"].map((name) => ({ id: `puzzle_pair_${side}_${name}`, label: `双节点：${side} ${name}` }))),
    { id: "puzzle_pair_solved", label: "双节点：两处都稳定" },
    { id: "puzzle_level_low", label: "水位：低" },
    { id: "puzzle_level_mid", label: "水位：中" },
    { id: "puzzle_level_high", label: "水位：高" },
    { id: "trial_puzzle_split_done", label: "分水已解开" },
    { id: "trial_puzzle_join_done", label: "断渠已接通" },
    { id: "trial_puzzle_ways_done", label: "真水路已打开" },
    { id: "trial_puzzle_pair_done", label: "两处节点已稳定" },
    { id: "trial_puzzle_can_perceive", label: "试玩：可以感知" },
    { id: "trial_puzzle_level_done", label: "水位已解开" },
  ],
  events: [
    { id: "TRIAL-PUZZLES-E-SPLIT", kind: "puzzle", areaId: SPLIT, puzzleId: "puzzle.trial-split", onComplete: { setFlags: ["trial_puzzle_split_done"], objectiveId: "TRIAL-PUZZLES-OBJ-ON" } },
    { id: "TRIAL-PUZZLES-E-JOIN", kind: "puzzle", areaId: JOIN, puzzleId: "puzzle.trial-join", onComplete: { setFlags: ["trial_puzzle_join_done"], objectiveId: "TRIAL-PUZZLES-OBJ-ON" } },
    { id: "TRIAL-PUZZLES-E-LEARN", kind: "area_enter", areaId: WAYS, onComplete: { setFlags: ["trial_puzzle_can_perceive"] } },
    { id: "TRIAL-PUZZLES-E-WAYS", kind: "puzzle", areaId: WAYS, puzzleId: "puzzle.trial-ways", onComplete: { setFlags: ["trial_puzzle_ways_done"], objectiveId: "TRIAL-PUZZLES-OBJ-ON" } },
    { id: "TRIAL-PUZZLES-E-PAIR", kind: "puzzle", areaId: PAIR, puzzleId: "puzzle.trial-pair", onComplete: { setFlags: ["trial_puzzle_pair_done"], objectiveId: "TRIAL-PUZZLES-OBJ-ON" } },
    { id: "TRIAL-PUZZLES-E-LEVEL", kind: "operate", targetId: `${LEVEL}-OUTLET`, requires: {}, onComplete: { setFlags: ["trial_puzzle_level_done"], objectiveId: "TRIAL-PUZZLES-OBJ-DONE" } },
  ],
  objectives: [
    { id: "TRIAL-PUZZLES-OBJ-SPLIT", label: "试玩谜题：让两边的水池都够用" },
    { id: "TRIAL-PUZZLES-OBJ-JOIN", label: "试玩谜题：转动石槽，把水接到水池" },
    { id: "TRIAL-PUZZLES-OBJ-WAYS", label: "试玩谜题：找出还通着的那条水路，打开它" },
    { id: "TRIAL-PUZZLES-OBJ-PAIR", label: "试玩谜题：让两处节点都稳定在刻线上" },
    { id: "TRIAL-PUZZLES-OBJ-LEVEL", label: "试玩谜题：改变水位，走到对面的出水口" },
    { id: "TRIAL-PUZZLES-OBJ-ON", label: "解开了。往东去下一间" },
    { id: "TRIAL-PUZZLES-OBJ-DONE", label: "试玩完成。重新开始可以再解一次。" },
  ],
  stages: [
    { id: "puzzle_split", areaId: SPLIT },
    { id: "puzzle_join", areaId: JOIN },
    { id: "puzzle_ways", areaId: WAYS },
    { id: "puzzle_pair", areaId: PAIR },
    { id: "puzzle_level", areaId: LEVEL },
  ],
  checkpoints: [
    { id: "TRIAL-PUZZLES-CP01", name: "分水", chapterId: "CH01", areaId: SPLIT, position: { x: 40, y: 402 }, facing: "east", planId: "TRIAL-PUZZLES-P-SPLIT", planStepIndex: 0, saveable: true },
    ...[["CP02", "断渠拼接", JOIN], ["CP03", "找真水路", WAYS], ["CP04", "双节点平衡", PAIR]].map(([id, name, areaId]) => (
      { id: `TRIAL-PUZZLES-${id}`, name, chapterId: "CH01", areaId, position: { x: 60, y: 402 }, facing: "east", planId: `TRIAL-PUZZLES-P-${areaId.slice("TRIAL-PUZZLE-".length)}`, planStepIndex: 0, trigger: { x: 56, y: 360, w: 12, h: 84 }, saveable: true }
    )),
    { id: "TRIAL-PUZZLES-CP05", name: "水位", chapterId: "CH01", areaId: LEVEL, position: { x: 60, y: 402 }, facing: "east", planId: "TRIAL-PUZZLES-P-LEVEL", planStepIndex: 0, trigger: { x: 56, y: 360, w: 12, h: 84 }, saveable: true },
  ],
  autopilotRoutes: [
    { id: "TRIAL-PUZZLES-R-SPLIT-1", areaId: SPLIT, targetLabel: "分水闸", targetMarkerId: `${SPLIT}-GATE`, waypoints: [{ x: 420, y: 402, tolerance: 4 }, { x: 420, y: 236, tolerance: 4 }, { x: 470, y: 232, tolerance: 4 }] },
    { id: "TRIAL-PUZZLES-R-SPLIT-2", areaId: SPLIT, targetLabel: "西边的挡板", targetMarkerId: `${SPLIT}-BOARD-WEST`, waypoints: [{ x: 336, y: 240, tolerance: 4 }] },
    { id: "TRIAL-PUZZLES-R-SPLIT-3", areaId: SPLIT, targetLabel: "东边的挡板", targetMarkerId: `${SPLIT}-BOARD-EAST`, waypoints: [{ x: 480, y: 260, tolerance: 4 }, { x: 624, y: 240, tolerance: 4 }] },
    { id: "TRIAL-PUZZLES-R-SPLIT-4", areaId: SPLIT, targetLabel: "下一间", targetMarkerId: `${SPLIT}-EXIT`, waypoints: [{ x: 700, y: 402, tolerance: 4 }, { x: 936, y: 402, tolerance: 6 }] },
    { id: "TRIAL-PUZZLES-R-JOIN-1", areaId: JOIN, targetLabel: "石槽一", targetMarkerId: `${JOIN}-A`, waypoints: [{ x: 48, y: 402, tolerance: 4 }, { x: 300, y: 402, tolerance: 4 }, { x: 354, y: 194, tolerance: 4 }] },
    { id: "TRIAL-PUZZLES-R-JOIN-2", areaId: JOIN, targetLabel: "石槽三", targetMarkerId: `${JOIN}-C`, waypoints: [{ x: 354, y: 300, tolerance: 4 }] },
    { id: "TRIAL-PUZZLES-R-JOIN-3", areaId: JOIN, targetLabel: "石槽四", targetMarkerId: `${JOIN}-D`, waypoints: [{ x: 354, y: 350, tolerance: 4 }, { x: 520, y: 346, tolerance: 4 }] },
    { id: "TRIAL-PUZZLES-R-JOIN-4", areaId: JOIN, targetLabel: "下一间", targetMarkerId: `${JOIN}-EXIT`, waypoints: [{ x: 700, y: 402, tolerance: 4 }, { x: 936, y: 402, tolerance: 6 }] },
    { id: "TRIAL-PUZZLES-R-WAYS-1", areaId: WAYS, targetLabel: "东边的闸门", targetMarkerId: `${WAYS}-EAST`, waypoints: [{ x: 48, y: 402, tolerance: 4 }, { x: 560, y: 402, tolerance: 4 }, { x: 700, y: 246, tolerance: 4 }] },
    { id: "TRIAL-PUZZLES-R-WAYS-2", areaId: WAYS, targetLabel: "下一间", targetMarkerId: `${WAYS}-EXIT`, waypoints: [{ x: 760, y: 402, tolerance: 4 }, { x: 936, y: 402, tolerance: 6 }] },
    { id: "TRIAL-PUZZLES-R-PAIR-1", areaId: PAIR, targetLabel: "西边的阀门", targetMarkerId: `${PAIR}-VALVE-WEST`, waypoints: [{ x: 48, y: 402, tolerance: 4 }, { x: 240, y: 402, tolerance: 4 }, { x: 284, y: 262, tolerance: 4 }] },
    { id: "TRIAL-PUZZLES-R-PAIR-2", areaId: PAIR, targetLabel: "东边的阀门", targetMarkerId: `${PAIR}-VALVE-EAST`, waypoints: [{ x: 400, y: 350, tolerance: 4 }, { x: 560, y: 370, tolerance: 4 }, { x: 664, y: 262, tolerance: 4 }] },
    { id: "TRIAL-PUZZLES-R-PAIR-3", areaId: PAIR, targetLabel: "下一间", targetMarkerId: `${PAIR}-EXIT`, waypoints: [{ x: 760, y: 402, tolerance: 4 }, { x: 936, y: 402, tolerance: 6 }] },
    { id: "TRIAL-PUZZLES-R-LEVEL-1", areaId: LEVEL, targetLabel: "西岸水轮", targetMarkerId: `${LEVEL}-WHEEL-WEST`, waypoints: [{ x: 48, y: 402, tolerance: 4 }, { x: 200, y: 402, tolerance: 4 }, { x: 260, y: 330, tolerance: 4 }] },
    { id: "TRIAL-PUZZLES-R-LEVEL-2", areaId: LEVEL, targetLabel: "对岸水轮", targetMarkerId: `${LEVEL}-WHEEL-EAST`, waypoints: [{ x: 270, y: 320, tolerance: 3 }, { x: 460, y: 320, tolerance: 3 }, { x: 480, y: 334, tolerance: 4 }] },
    { id: "TRIAL-PUZZLES-R-LEVEL-3", areaId: LEVEL, targetLabel: "出水口", targetMarkerId: `${LEVEL}-OUTLET`, waypoints: [{ x: 560, y: 220, tolerance: 3 }, { x: 780, y: 220, tolerance: 3 }, { x: 830, y: 230, tolerance: 4 }] },
  ],
  autopilotPlans: [
    {
      id: "TRIAL-PUZZLES-P-SPLIT",
      areaId: SPLIT,
      next: "TRIAL-PUZZLES-P-JOIN",
      steps: [
        { kind: "walk", routeId: "TRIAL-PUZZLES-R-SPLIT-1" },
        { kind: "operate", targetId: `${SPLIT}-GATE`, to: 1 },
        { kind: "walk", routeId: "TRIAL-PUZZLES-R-SPLIT-2" },
        { kind: "operate", targetId: `${SPLIT}-BOARD-WEST`, to: 1 },
        { kind: "walk", routeId: "TRIAL-PUZZLES-R-SPLIT-3" },
        { kind: "operate", targetId: `${SPLIT}-BOARD-EAST`, to: 1 },
        { kind: "walk", routeId: "TRIAL-PUZZLES-R-SPLIT-4", untilStage: "puzzle_join" },
      ],
    },
    {
      id: "TRIAL-PUZZLES-P-JOIN",
      areaId: JOIN,
      next: "TRIAL-PUZZLES-P-WAYS",
      steps: [
        { kind: "walk", routeId: "TRIAL-PUZZLES-R-JOIN-1" },
        { kind: "operate", targetId: `${JOIN}-A`, to: 2 },
        { kind: "walk", routeId: "TRIAL-PUZZLES-R-JOIN-2" },
        { kind: "operate", targetId: `${JOIN}-C`, to: 0 },
        { kind: "walk", routeId: "TRIAL-PUZZLES-R-JOIN-3" },
        { kind: "operate", targetId: `${JOIN}-D`, to: 1 },
        { kind: "walk", routeId: "TRIAL-PUZZLES-R-JOIN-4", untilStage: "puzzle_ways" },
      ],
    },
    {
      id: "TRIAL-PUZZLES-P-WAYS",
      areaId: WAYS,
      next: "TRIAL-PUZZLES-P-PAIR",
      steps: [
        { kind: "walk", routeId: "TRIAL-PUZZLES-R-WAYS-1" },
        { kind: "operate", targetId: `${WAYS}-EAST`, to: 1 },
        { kind: "walk", routeId: "TRIAL-PUZZLES-R-WAYS-2", untilStage: "puzzle_pair" },
      ],
    },
    {
      id: "TRIAL-PUZZLES-P-PAIR",
      areaId: PAIR,
      next: "TRIAL-PUZZLES-P-LEVEL",
      steps: [
        { kind: "walk", routeId: "TRIAL-PUZZLES-R-PAIR-1" },
        { kind: "operate", targetId: `${PAIR}-VALVE-WEST`, to: 2 },
        { kind: "walk", routeId: "TRIAL-PUZZLES-R-PAIR-2" },
        { kind: "operate", targetId: `${PAIR}-VALVE-EAST`, to: 2 },
        { kind: "walk", routeId: "TRIAL-PUZZLES-R-PAIR-3", untilStage: "puzzle_level" },
      ],
    },
    {
      id: "TRIAL-PUZZLES-P-LEVEL",
      areaId: LEVEL,
      steps: [
        { kind: "walk", routeId: "TRIAL-PUZZLES-R-LEVEL-1" },
        { kind: "operate", targetId: `${LEVEL}-WHEEL-WEST`, to: 0 },
        { kind: "walk", routeId: "TRIAL-PUZZLES-R-LEVEL-2" },
        { kind: "operate", targetId: `${LEVEL}-WHEEL-EAST`, to: 2 },
        { kind: "walk", routeId: "TRIAL-PUZZLES-R-LEVEL-3" },
        { kind: "interact", targetId: `${LEVEL}-OUTLET`, eventId: "TRIAL-PUZZLES-E-LEVEL" },
      ],
    },
  ],
};
