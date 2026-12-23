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
const core = (name, label, more = {}) => ({ ...device(name, label, more), id: `CH04-A04-${name}`, areaId: "CH04-A04", markerId: `CH04-A04-${name}`, puzzleId: "puzzle.ch04-core" });
/** What the great pool gains: a share by every open gate, less what goes back. */
const NET = { settlement: 1, farm: 1, city: 1, return: -1 };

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
    {
      id: "CH04-ENC-CORE-GUARDIAN",
      areaId: "CH04-A05",
      eventId: "CH04-E009",
      trigger: { x: 160, y: 166, w: 600, h: 290 },
      enemies: [{ typeId: "CH04-BOSS-CORE-GUARDIAN", x: 560, y: 310, facing: "north" }],
      // Up into the passage too: nobody waits there out of its reach.
      bounds: { x: 98, y: 50, w: 764, h: 432 },
      devices: [{ id: "guard-hall", markerId: "CH04-A05-VALVE", channel: { x: 300, y: 120, w: 44, h: 380 }, basin: { x: 288, y: 58, w: 68, h: 62 }, flow: "south" }],
      startHint: "石环转了起来。它不许任何人改动指令。",
      doneHint: "石环都落在了地上。设施的锁松开了。",
    },
  ],
  enemyTypes: [
    {
      // Combat design section 5.5: a pillar with three rings. It knows one thing: the orders must not be changed.
      id: "CH04-BOSS-CORE-GUARDIAN",
      name: "核心守卫",
      figure: "coreGuardian",
      behaviour: "guardian",
      speed: 45,
      halfSize: 16,
      cooldownSteps: 30,
      damage: 1,
      invulnSteps: 10,
      hurtPhases: ["recovery"],
      hitRecoverySteps: 16,
      changeSteps: 60,
      // What the three bosses before it taught, one form each; the last form adds the only new thing.
      forms: [
        { hp: 7, pattern: ["slam", "slam", "quake"] },
        { hp: 7, pattern: ["push", "sweep", "slam"], hint: "环片伸了出来。小心正前方。" },
        { hp: 7, pattern: ["spout", "push", "quake"], hint: "地下在渗水。别站着不动。" },
        { hp: 7, pattern: ["ring", "quake", "spout"], hint: "外圈亮了，中间没有。往里走。" },
      ],
      attacks: {
        slam: { attackStartDistance: 44, telegraphOffset: 26, telegraphRadius: 26, windupSteps: 50, strikeSteps: 8, recoverySteps: 35 },
        quake: { attackStartDistance: 44, telegraphOffset: 0, telegraphRadius: 56, windupSteps: 70, strikeSteps: 8, recoverySteps: 80 },
        sweep: { attackStartDistance: 44, telegraphOffset: 0, telegraphRadius: 72, telegraphHalf: true, windupSteps: 60, strikeSteps: 8, recoverySteps: 55 },
        push: { attackStartDistance: 130, laneLength: 150, laneWidth: 36, staysPut: true, windupSteps: 60, strikeSteps: 14, recoverySteps: 60 },
        spout: { attackStartDistance: 190, aimsAtPlayer: true, telegraphRadius: 30, windupSteps: 55, strikeSteps: 8, recoverySteps: 45 },
        // The way out is inwards: up to it, where nothing lights up.
        ring: { attackStartDistance: 80, telegraphOffset: 0, telegraphRadius: 130, telegraphInner: 54, windupSteps: 75, strikeSteps: 8, recoverySteps: 60 },
      },
    },
  ],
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
    {
      // Every open gate gives the pool one share more, the return gate lets up to two go. Standing still is not enough:
      // the two places with a node of their own must be let go, the city must not.
      id: "puzzle.ch04-core",
      chapterId: "CH04",
      areaId: "CH04-A04",
      eventId: "CH04-E011",
      solvedWhen: "ch04_core_balanced",
      parts: { settlement: { positions: 2, start: 1 }, farm: { positions: 2, start: 1 }, city: { positions: 2, start: 1 }, return: { positions: 3, start: 0 } },
      flags: [
        ...["settlement", "farm", "city"].map((place) => ({ id: `ch04_core_${place}_open`, when: [{ at: { [place]: [1] } }] })),
        { id: "ch04_core_return_half", when: [{ at: { return: [1] } }] },
        { id: "ch04_core_return_full", when: [{ at: { return: [2] } }] },
        { id: "ch04_core_rising", when: [{ sum: NET, min: 1 }] },
        { id: "ch04_core_level", when: [{ sum: NET, min: 0, max: 0 }] },
        { id: "ch04_core_falling", when: [{ sum: NET, max: -1 }] },
        // As much goes back as the city gives.
        { id: "ch04_core_city_fed", when: [{ at: { city: [1], return: [1, 2] } }] },
        { id: "ch04_core_all_shut", when: [{ at: { settlement: [0], farm: [0], city: [0] } }] },
        { id: "ch04_core_balanced", when: [{ at: { settlement: [0], farm: [0], city: [1] }, flags: ["ch04_core_level"] }] },
      ],
      saysWhen: { ch04_core_all_shut: "CH04-DLG-006" },
      // Until Theron turns the ring the three gates stand shut like the fourth.
      seenBefore: { flag: "ch04_core_started", places: { settlement: 0, farm: 0, city: 0 } },
    },
  ],
  puzzleHints: [
    {
      id: "hints.ch04-core",
      areaId: "CH04-A04",
      eventId: "CH04-E011",
      afterFlag: "ch04_core_started",
      markerIds: ["CH04-A04-SETTLEMENT", "CH04-A04-FARM", "CH04-A04-CITY", "CH04-A04-RETURN"],
      lines: ["看看关上一道闸门后，那个地方的水位管怎么变。", "有的地方自己站得住，有的地方还不行。", "先关上聚落和农地的闸门，再动回水闸。"],
    },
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
    core("SETTLEMENT", "聚落的闸门", { partId: "settlement", actions: ["打开闸门", "关上闸门"] }),
    core("FARM", "农地的闸门", { partId: "farm", actions: ["打开闸门", "关上闸门"] }),
    core("CITY", "城市的闸门", { partId: "city", actions: ["打开闸门", "关上闸门"] }),
    core("RETURN", "回水闸", { partId: "return", actions: ["开一半", "全打开", "关上"] }),
    core("RESET", "复位石盘"),
  ],
};
