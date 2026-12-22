/**
 * @module data/ch02-play
 * Responsibility: chapter 2's encounters and boss, and its puzzles with their moving parts and hints (forms: data/ch01-encounters,
 *   rules/puzzles, data/puzzle-hints).
 * Owns state: none (static content).
 * Public API: CH02_PLAY
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-02/chapter-02-master-v1.0.md sections 4 and 5. Hints: chapter-02-texts section 5.
 */
const device = (area, name, puzzleId, label, more = {}) => ({ id: `CH02-${area}-${name}`, kind: "puzzle", name: label, areaId: `CH02-${area}`, markerId: `CH02-${area}-${name}`, interactRadius: 42, puzzleId, ...more });
const RAIDER = "CH01-ENEMY-MELEE";
const THROWER = "ENEMY-STONE-THROWER";
const GATES = [["WEST", "西边的闸门"], ["MIDDLE", "中间的闸门"], ["EAST", "东边的闸门"]];
const STONES = ["A", "B", "C", "D"];

export const CH02_PLAY = {
  encounters: [
    {
      id: "CH02-ENC-ROAD",
      areaId: "CH02-A01",
      eventId: "CH02-E002",
      trigger: { x: 600, y: 160, w: 270, h: 270 },
      enemies: [{ typeId: RAIDER, x: 800, y: 240, facing: "west" }, { typeId: RAIDER, x: 820, y: 360, facing: "west" }],
      startHint: "林间有两个身影，一起逼了过来。",
    },
    {
      // The old defence beside the gate; there is no way into the city round it.
      id: "CH02-ENC-GATE",
      areaId: "CH02-A03",
      eventId: "CH02-E007",
      trigger: { x: 130, y: 80, w: 340, h: 450 },
      enemies: [{ typeId: THROWER, x: 410, y: 270, facing: "west" }],
      startHint: "城门旁的旧装置抬起了石臂。别站在原地。",
    },
    {
      // Roots have grown down the old channel, and the raider with them. The first fight with water to let loose.
      id: "CH02-ENC-CORRIDOR",
      areaId: "CH02-A06",
      eventId: "CH02-E012",
      trigger: { x: 100, y: 130, w: 350, h: 350 },
      enemies: [{ typeId: RAIDER, x: 380, y: 230, facing: "west" }, { typeId: THROWER, x: 420, y: 360, facing: "west" }],
      devices: [{ id: "corridor", markerId: "CH02-A06-VALVE", channel: { x: 250, y: 130, w: 44, h: 300 }, basin: { x: 238, y: 72, w: 68, h: 58 }, flow: "south" }],
      startHint: "旁边有条干水道。把它们引过去，再放水。",
    },
    {
      id: "CH02-ENC-GATEKEEPER",
      areaId: "CH02-A08",
      eventId: "CH02-E015",
      trigger: { x: 190, y: 130, w: 580, h: 350 },
      enemies: [{ typeId: "CH02-BOSS-GATEKEEPER", x: 620, y: 280, facing: "west" }],
      bounds: { x: 20, y: 80, w: 850, h: 384 },
      devices: [{ id: "hall", markerId: "CH02-A08-VALVE", channel: { x: 424, y: 130, w: 44, h: 310 }, basin: { x: 412, y: 66, w: 68, h: 64 }, flow: "south" }],
      startHint: "闸口的守卫动了。等它收招，再动手。",
      doneHint: "转轮停了下来。它不再守着门。",
    },
  ],
  enemyTypes: [
    {
      // Combat design section 5.3: metal and stone, two gate plates for arms. It only knows that nobody may pass.
      id: "CH02-BOSS-GATEKEEPER",
      name: "闸口守卫",
      figure: "gatekeeper",
      behaviour: "guardian",
      speed: 45,
      halfSize: 16,
      cooldownSteps: 30,
      damage: 1,
      invulnSteps: 10,
      hurtPhases: ["recovery"],
      hitRecoverySteps: 16,
      changeSteps: 60,
      forms: [
        { hp: 8, pattern: ["slam", "slam", "sweep"] },
        // It opens with what is new.
        { hp: 8, pattern: ["push", "slam", "sweep"], hint: "它并拢了闸板。小心正前方。" },
      ],
      attacks: {
        slam: { attackStartDistance: 44, telegraphOffset: 26, telegraphRadius: 26, windupSteps: 50, strikeSteps: 8, recoverySteps: 35 },
        sweep: { attackStartDistance: 44, telegraphOffset: 0, telegraphRadius: 72, telegraphHalf: true, windupSteps: 60, strikeSteps: 8, recoverySteps: 55 },
        // The plates go out along the strip, the machine itself stays where it is.
        push: { attackStartDistance: 120, laneLength: 150, laneWidth: 36, staysPut: true, windupSteps: 60, strikeSteps: 8, recoverySteps: 60 },
      },
    },
  ],
  puzzles: [
    {
      id: "puzzle.ch02-split",
      chapterId: "CH02",
      areaId: "CH02-A06",
      eventId: "CH02-E013",
      solvedWhen: "ch02_split_solved",
      // Four shares of water: the gate gives the well 1, 2 or 3 and the rest to the depth; the side way takes one of those.
      parts: { gate: { positions: 3, start: 0 }, side: { positions: 2, start: 0 } },
      flags: [
        ...[1, 2, 3].map((share) => ({ id: `ch02_split_well_${share}`, when: [{ at: { gate: [share - 1] } }] })),
        ...[1, 2, 3].map((share) => ({ id: `ch02_split_deep_${share}`, when: [{ at: { gate: [3 - share] } }] })),
        ...[1, 2, 3].map((share) => ({ id: `ch02_split_deep_net_${share}`, when: [{ sum: { gate: -1, side: 1 }, plus: 2, min: share, max: share }] })),
        { id: "ch02_split_leaks", when: [{ at: { side: [0] } }] },
        { id: "ch02_split_well_enough", when: [{ sum: { gate: 1 }, min: 1 }] },
        { id: "ch02_split_deep_enough", when: [{ sum: { gate: -1, side: 1 }, plus: 2, min: 2 }] },
        { id: "ch02_split_solved", when: [{ flags: ["ch02_split_well_enough", "ch02_split_deep_enough"] }] },
      ],
    },
    {
      id: "puzzle.ch02-level",
      chapterId: "CH02",
      areaId: "CH02-A07",
      // Done by opening the way on from the far side; the wheels go on working, so that the player can walk back.
      eventId: "CH02-E014",
      keepsMoving: true,
      parts: { level: { positions: 3, start: 1 } },
      flags: ["low", "mid", "high"].map((level, index) => ({ id: `ch02_level_${level}`, when: [{ at: { level: [index] } }] })),
    },
    {
      // Which of the three old ways still carries water. A wrong gate falls shut again.
      id: "puzzle.ch02-pool",
      chapterId: "CH02",
      areaId: "CH02-A03",
      eventId: "CH02-E020",
      solvedWhen: "ch02_pool_water",
      parts: { west: { positions: 2, start: 0 }, middle: { positions: 2, start: 0, fallsBack: true }, east: { positions: 2, start: 0, fallsBack: true } },
      flags: [{ id: "ch02_pool_water", when: [{ at: { west: [1] } }] }],
    },
    {
      id: "puzzle.ch02-canyon",
      chapterId: "CH02",
      areaId: "CH02-A02",
      eventId: "CH02-E005",
      solvedWhen: "ch02_canyon_solved",
      // An elbow opens to north and east at 0 and turns on clockwise; the straight one lies north-south at 0.
      // The water comes from the west into a; stone b belongs to no way that reaches the facility.
      parts: { a: { positions: 4, start: 0 }, b: { positions: 4, start: 1 }, c: { positions: 4, start: 2 }, d: { positions: 2, start: 0 } },
      flags: [
        { id: "ch02_canyon_a_wet", when: [{ at: { a: [2, 3] } }] },
        { id: "ch02_canyon_a_down", when: [{ at: { a: [2] } }] },
        { id: "ch02_canyon_a_up", when: [{ at: { a: [3] } }] },
        { id: "ch02_canyon_c_wet", when: [{ flags: ["ch02_canyon_a_down"], at: { c: [0, 3] } }] },
        { id: "ch02_canyon_c_on", when: [{ flags: ["ch02_canyon_a_down"], at: { c: [0] } }] },
        { id: "ch02_canyon_c_back", when: [{ flags: ["ch02_canyon_a_down"], at: { c: [3] } }] },
        { id: "ch02_canyon_solved", when: [{ flags: ["ch02_canyon_c_on"], at: { d: [1] } }] },
      ],
    },
  ],
  puzzleHints: [
    {
      id: "hints.ch02-split",
      areaId: "CH02-A06",
      eventId: "CH02-E013",
      afterFlag: "ch02_corridor_fight_done",
      markerIds: ["CH02-A06-GATE", "CH02-A06-BOARD"],
      lines: ["看看哪里的水没有流进两条槽。", "水只有这么多，漏掉的水哪边也到不了。", "先堵住旁路，再调分水闸。"],
    },
    {
      id: "hints.ch02-level",
      areaId: "CH02-A07",
      eventId: "CH02-E014",
      markerIds: ["CH02-A07-WHEEL-WEST", "CH02-A07-WHEEL-EAST"],
      lines: ["看看墙上的水痕和浮板。", "水高时浮板能走，水低时露出下面的路。", "先降低水位，走到对岸的水轮。"],
    },
    {
      id: "hints.ch02-pool",
      areaId: "CH02-A03",
      eventId: "CH02-E020",
      afterFlag: "ch02_inlet_seen",
      markerIds: GATES.map(([name]) => `CH02-A03-GATE-${name}`),
      lines: ["比一比三条水路旁边的地面。", "还通着的水路，旁边会留下潮湿的痕迹。", "找到又湿又有绿芽的那一边。"],
    },
    {
      id: "hints.ch02-canyon",
      areaId: "CH02-A02",
      eventId: "CH02-E005",
      afterFlag: "ch02_core_touched",
      markerIds: STONES.map((name) => `CH02-A02-STONE-${name}`),
      lines: ["看看水停在哪一块石槽。", "相邻两块石槽的开口要对上，水才会过去。", "从有水的那一块开始，一块一块往下接。"],
    },
  ],
  interactables: [
    ...STONES.map((name, index) => device("A02", `STONE-${name}`, "puzzle.ch02-canyon", `石槽${"一二三四"[index]}`, { partId: name.toLowerCase(), interactRadius: 54 })),
    ...GATES.map(([name, label]) => device("A03", `GATE-${name}`, "puzzle.ch02-pool", label, { partId: name.toLowerCase() })),
    device("A02", "RESET", "puzzle.ch02-canyon", "复位石盘"),
    device("A06", "GATE", "puzzle.ch02-split", "分水闸", { partId: "gate" }),
    device("A06", "BOARD", "puzzle.ch02-split", "旁路的挡板", { partId: "side" }),
    device("A06", "RESET", "puzzle.ch02-split", "复位石盘"),
    // The west wheel only lowers the water and lets it come back; the other one can also fill the pools.
    device("A07", "WHEEL-WEST", "puzzle.ch02-level", "西岸水轮", { partId: "level", cycle: [1, 0] }),
    device("A07", "WHEEL-EAST", "puzzle.ch02-level", "对岸水轮", { partId: "level", cycle: [0, 2, 1] }),
    device("A07", "RESET", "puzzle.ch02-level", "复位石盘"),
  ],
};
