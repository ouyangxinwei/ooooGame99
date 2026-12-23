/**
 * @module data/ch04-play
 * Responsibility: chapter 4's encounters, and its puzzles with their moving parts and hints (forms: data/ch01-encounters,
 *   rules/puzzles, data/puzzle-hints).
 * Owns state: none (static content).
 * Public API: CH04_PLAY
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-04/chapter-04-master-v1.0.md sections 4 and 5. Hints: chapter-04-texts
 * sections 4 and 5.
 */
const device = (name, label, more = {}) => ({ id: `CH04-A03-${name}`, kind: "puzzle", name: label, areaId: "CH04-A03", markerId: `CH04-A03-${name}`, interactRadius: 42, puzzleId: "puzzle.ch04-upkeep", ...more });

/**
 * The works (E006). 3, 6 or 9 shares of water come in; the bypass takes 2 once its stone (open to north and east at 0)
 * joins it to the basin. The gate halves what is left, or leans to one side and leaves the other a single share. Each
 * side channel needs exactly 2. East at 0, even at 1, west at 2.
 */
const EVEN = 1;
const WAYS = [0, 1, 2].flatMap((pressure) => [true, false].flatMap((fed) => ["east", "even", "west"].map((leans, gate) => {
  const left = 3 * (pressure + 1) - (fed ? 2 : 0);
  const share = (side) => (gate === EVEN ? left / 2 : leans === side ? left - 1 : 1);
  return { at: { pressure: [pressure], bypass: fed ? [0] : [1, 2, 3], gate: [gate] }, left, west: share("west"), east: share("east") };
})));
const LEVELS = { low: (shares) => shares < 2, right: (shares) => shares === 2, over: (shares) => shares > 2 };
const when = (test) => WAYS.filter(test).map(({ at }) => ({ at }));

export const CH04_PLAY = {
  encounters: [
    {
      // One runs, one leaps: who steps aside from the one must not end up before the other.
      id: "CH04-ENC-OUTSKIRTS",
      areaId: "CH04-A01",
      eventId: "CH04-E002",
      trigger: { x: 370, y: 130, w: 500, h: 350 },
      enemies: [{ typeId: "ENEMY-HORNED-CHARGER", x: 660, y: 300, facing: "west" }, { typeId: "CH01-ENEMY-MELEE", x: 700, y: 220, facing: "west" }],
      startHint: "一个要冲，一个要扑。先看清楚往哪边躲。",
    },
    {
      // One blocks, one throws, one leaps; the dry channel in the west can carry off who comes across it.
      id: "CH04-ENC-UPKEEP",
      areaId: "CH04-A03",
      eventId: "CH04-E005",
      trigger: { x: 90, y: 240, w: 770, h: 240 },
      enemies: [{ typeId: "ENEMY-SHIELD-WARDEN", x: 460, y: 330, facing: "west" }, { typeId: "ENEMY-STONE-THROWER", x: 640, y: 420, facing: "west" }, { typeId: "CH01-ENEMY-MELEE", x: 540, y: 280, facing: "west" }],
      devices: [{ id: "upkeep", markerId: "CH04-A03-VALVE", channel: { x: 250, y: 240, w: 44, h: 238 }, basin: { x: 238, y: 196, w: 68, h: 44 }, flow: "south" }],
      startHint: "三个一起来了。每次只会有一个出手。",
    },
  ],
  enemyTypes: [],
  puzzles: [
    {
      id: "puzzle.ch04-upkeep",
      chapterId: "CH04",
      areaId: "CH04-A03",
      eventId: "CH04-E006",
      solvedWhen: "ch04_upkeep_solved",
      parts: { pressure: { positions: 3, start: 2 }, bypass: { positions: 4, start: 2 }, gate: { positions: 3, start: 2 } },
      flags: [
        ...[0, 1, 2].map((level) => ({ id: `ch04_upkeep_main_${level}`, when: [{ at: { pressure: [level] } }] })),
        ...["west", "east"].flatMap((side) => Object.entries(LEVELS).map(([level, test]) => ({ id: `ch04_upkeep_${side}_${level}`, when: when((way) => test(way[side])) }))),
        { id: "ch04_upkeep_stone_wet", when: [{ at: { bypass: [0, 3] } }] },
        { id: "ch04_upkeep_buffer_fed", when: [{ at: { bypass: [0] } }] },
        { id: "ch04_upkeep_spill", when: when(({ left }) => left > 4) },
        { id: "ch04_upkeep_solved", when: [{ flags: ["ch04_upkeep_west_right", "ch04_upkeep_east_right", "ch04_upkeep_buffer_fed"] }] },
      ],
    },
  ],
  puzzleHints: [
    {
      id: "hints.ch04-upkeep",
      areaId: "CH04-A03",
      eventId: "CH04-E006",
      afterFlag: "ch04_upkeep_fight_done",
      markerIds: ["CH04-A03-PRESSURE", "CH04-A03-BYPASS", "CH04-A03-GATE"],
      lines: ["看看水从哪里溢了出来。", "来的水太多，怎么分都会溢；太少，又不够分。", "先把压力调低一档，再把旁路接到缓冲渠。"],
    },
  ],
  interactables: [
    // Down one step at a time, and from the lowest back to the highest.
    device("PRESSURE", "压力调节器", { partId: "pressure", cycle: [2, 1, 0] }),
    device("BYPASS", "旁路石槽", { partId: "bypass", interactRadius: 54 }),
    device("GATE", "分水闸", { partId: "gate", cycle: [2, 1, 0] }),
    device("RESET", "复位石盘"),
  ],
};
