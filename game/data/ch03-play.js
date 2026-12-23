/**
 * @module data/ch03-play
 * Responsibility: chapter 3's encounters, and its puzzles with their moving parts and hints (forms: data/ch01-encounters,
 *   rules/puzzles, data/puzzle-hints).
 * Owns state: none (static content).
 * Public API: CH03_PLAY
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-03/chapter-03-master-v1.0.md sections 4 and 5. Hints: chapter-03-texts
 * sections 4 and 5.
 */
const device = (area, name, puzzleId, label, more = {}) => ({ id: `CH03-${area}-${name}`, kind: "puzzle", name: label, areaId: `CH03-${area}`, markerId: `CH03-${area}-${name}`, interactRadius: 42, puzzleId, ...more });
const STONES = ["A", "B", "C", "D"];

export const CH03_PLAY = {
  encounters: [
    {
      // The old machine that watches the branch. The room is wide: there is always a way round its shield.
      id: "CH03-ENC-GALLERY",
      areaId: "CH03-A01",
      eventId: "CH03-E003",
      trigger: { x: 540, y: 60, w: 370, h: 420 },
      enemies: [{ typeId: "ENEMY-SHIELD-WARDEN", x: 740, y: 280, facing: "west" }],
      startHint: "它举着盾，正面打不进去。绕到旁边去。",
    },
    {
      // An animal that came for the water. The rocks leave it the whole width of the road.
      id: "CH03-ENC-EDGE",
      areaId: "CH03-A03",
      eventId: "CH03-E006",
      trigger: { x: 130, y: 304, w: 420, h: 212 },
      enemies: [{ typeId: "ENEMY-HORNED-CHARGER", x: 430, y: 420, facing: "west" }],
      startHint: "它低下了头。往旁边躲，别往后退。",
    },
  ],
  puzzles: [
    {
      id: "puzzle.ch03-edge",
      chapterId: "CH03",
      areaId: "CH03-A03",
      eventId: "CH03-E008",
      solvedWhen: "ch03_edge_enough",
      // Four shares of water. The intake takes 2, with its board let down 1. The gate is shut at 0; at 1 the cistern gets
      // 2 and the field what is left, at 2 the other way round. The cistern needs 2, the field 1.
      parts: { gate: { positions: 3, start: 0 }, board: { positions: 2, start: 0 } },
      flags: [
        { id: "ch03_edge_full", when: [{ at: { gate: [0] } }] },
        { id: "ch03_edge_shared", when: [{ at: { gate: [1, 2] } }] },
        { id: "ch03_edge_intake_2", when: [{ at: { board: [0] } }] },
        { id: "ch03_edge_intake_1", when: [{ at: { board: [1] } }] },
        { id: "ch03_edge_cistern_2", when: [{ at: { gate: [1] } }] },
        { id: "ch03_edge_cistern_1", when: [{ at: { gate: [2], board: [1] } }] },
        { id: "ch03_edge_field_2", when: [{ at: { gate: [2] } }] },
        { id: "ch03_edge_field_1", when: [{ at: { gate: [1], board: [1] } }] },
        { id: "ch03_edge_field_wet", when: [{ flags: ["ch03_edge_field_1"] }, { flags: ["ch03_edge_field_2"] }] },
        { id: "ch03_edge_enough", when: [{ flags: ["ch03_edge_cistern_2", "ch03_edge_field_wet"] }] },
      ],
    },
    {
      id: "puzzle.ch03-station",
      chapterId: "CH03",
      areaId: "CH03-A02",
      eventId: "CH03-E004",
      solvedWhen: "ch03_station_solved",
      // a has three openings: all but west at 0, turning on clockwise; b is an elbow, open to north and east at 0; the
      // straight ones lie north-south at 0. The water comes from the west into a.
      parts: { a: { positions: 4, start: 0 }, b: { positions: 4, start: 3 }, c: { positions: 2, start: 0 }, d: { positions: 2, start: 0 } },
      flags: [
        { id: "ch03_station_fed", when: [{ at: { a: [1, 2, 3] } }] },
        { id: "ch03_station_up", when: [{ at: { a: [2, 3] } }] },
        { id: "ch03_station_down", when: [{ at: { a: [1, 2] } }] },
        { id: "ch03_station_spill", when: [{ at: { a: [1, 3] } }] },
        { id: "ch03_station_turn_wet", when: [{ flags: ["ch03_station_up"], at: { b: [1, 2] } }] },
        { id: "ch03_station_turn_on", when: [{ flags: ["ch03_station_up"], at: { b: [1] } }] },
        { id: "ch03_station_turn_back", when: [{ flags: ["ch03_station_up"], at: { b: [2] } }] },
        { id: "ch03_station_upper", when: [{ flags: ["ch03_station_turn_on"], at: { c: [1] } }] },
        { id: "ch03_station_lower", when: [{ flags: ["ch03_station_down"], at: { d: [1] } }] },
        { id: "ch03_station_solved", when: [{ flags: ["ch03_station_upper", "ch03_station_lower"] }] },
      ],
    },
  ],
  puzzleHints: [
    {
      id: "hints.ch03-edge",
      areaId: "CH03-A03",
      eventId: "CH03-E008",
      afterFlag: "ch03_drawer_talked",
      markerIds: ["CH03-A03-GATE", "CH03-A03-BOARD"],
      lines: ["看看水都流到哪里去了。", "抽水口拿走的水，水窖和菜地都用不到。", "先放下抽水口的挡板，再调分水闸。"],
    },
    {
      id: "hints.ch03-station",
      areaId: "CH03-A02",
      eventId: "CH03-E004",
      markerIds: STONES.map((name) => `CH03-A02-STONE-${name}`),
      lines: ["看看水要到几个地方。", "有一块石槽有三个开口，水能从那里分开。", "先转三个开口的那一块，让它接住来水。"],
    },
  ],
  interactables: [
    ...STONES.map((name, index) => device("A02", `STONE-${name}`, "puzzle.ch03-station", `石槽${"一二三四"[index]}`, { partId: name.toLowerCase(), interactRadius: 54 })),
    device("A03", "GATE", "puzzle.ch03-edge", "分水闸", { partId: "gate" }),
    device("A03", "BOARD", "puzzle.ch03-edge", "抽水口的挡板", { partId: "board" }),
    device("A03", "RESET", "puzzle.ch03-edge", "复位石盘"),
    device("A02", "RESET", "puzzle.ch03-station", "复位石盘"),
  ],
};
