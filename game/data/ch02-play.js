/**
 * @module data/ch02-play
 * Responsibility: chapter 2's encounters, and its puzzles with their moving parts and hints (forms: data/ch01-encounters,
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
  ],
  puzzles: [
    {
      // Which of the three old ways still carries water. A wrong gate falls shut again.
      id: "puzzle.ch02-pool",
      areaId: "CH02-A03",
      eventId: "CH02-E020",
      solvedWhen: "ch02_pool_water",
      parts: { west: { positions: 2, start: 0 }, middle: { positions: 2, start: 0, fallsBack: true }, east: { positions: 2, start: 0, fallsBack: true } },
      flags: [{ id: "ch02_pool_water", when: [{ at: { west: [1] } }] }],
    },
    {
      id: "puzzle.ch02-canyon",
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
  ],
};
