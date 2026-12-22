/**
 * @module data/trial-puzzles
 * Responsibility: the place where the kinds of water puzzles are tried (0149): ?trial=puzzles, one room after another.
 * Owns state: none (static content).
 * Public API: TRIAL_PUZZLES
 * Depends on: none (how a puzzle is written: rules/puzzles)
 *
 * The puzzles are used in the game from chapter 2 on (puzzle design section 5); these rooms are not the design of any
 * place there. Every way out is open, so a room can also be left unsolved, except where the water itself is the way.
 */
const SPLIT = "TRIAL-PUZZLE-SPLIT";
const LEVEL = "TRIAL-PUZZLE-LEVEL";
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
  config: { startCheckpointId: "TRIAL-PUZZLES-CP01", startObjectiveId: "TRIAL-PUZZLES-OBJ-SPLIT" },
  areas: [
    {
      id: SPLIT,
      order: "试玩",
      name: "试玩谜题：分水",
      width: 960,
      height: 540,
      ground: "ruins",
      decor: [
        { kind: "ruinfloor", x: 60, y: 130, w: 840, h: 330, label: "" },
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
      exits: [exitTo(SPLIT, LEVEL, { stage: "puzzle_level", objectiveId: "TRIAL-PUZZLES-OBJ-LEVEL" })],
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
    { id: "puzzle_level_low", label: "水位：低" },
    { id: "puzzle_level_mid", label: "水位：中" },
    { id: "puzzle_level_high", label: "水位：高" },
    { id: "trial_puzzle_split_done", label: "分水已解开" },
    { id: "trial_puzzle_level_done", label: "水位已解开" },
  ],
  events: [
    { id: "TRIAL-PUZZLES-E-SPLIT", kind: "puzzle", areaId: SPLIT, puzzleId: "puzzle.trial-split", onComplete: { setFlags: ["trial_puzzle_split_done"], objectiveId: "TRIAL-PUZZLES-OBJ-ON" } },
    { id: "TRIAL-PUZZLES-E-LEVEL", kind: "operate", targetId: `${LEVEL}-OUTLET`, requires: {}, onComplete: { setFlags: ["trial_puzzle_level_done"], objectiveId: "TRIAL-PUZZLES-OBJ-DONE" } },
  ],
  objectives: [
    { id: "TRIAL-PUZZLES-OBJ-SPLIT", label: "试玩谜题：让两边的水池都够用" },
    { id: "TRIAL-PUZZLES-OBJ-LEVEL", label: "试玩谜题：改变水位，走到对面的出水口" },
    { id: "TRIAL-PUZZLES-OBJ-ON", label: "解开了。往东去下一间" },
    { id: "TRIAL-PUZZLES-OBJ-DONE", label: "试玩完成。重新开始可以再解一次。" },
  ],
  stages: [
    { id: "puzzle_split", areaId: SPLIT },
    { id: "puzzle_level", areaId: LEVEL },
  ],
  checkpoints: [
    { id: "TRIAL-PUZZLES-CP01", name: "分水", chapterId: "CH01", areaId: SPLIT, position: { x: 40, y: 402 }, facing: "east", planId: "TRIAL-PUZZLES-P-SPLIT", planStepIndex: 0, saveable: true },
    { id: "TRIAL-PUZZLES-CP05", name: "水位", chapterId: "CH01", areaId: LEVEL, position: { x: 60, y: 402 }, facing: "east", planId: "TRIAL-PUZZLES-P-LEVEL", planStepIndex: 0, trigger: { x: 56, y: 360, w: 12, h: 84 }, saveable: true },
  ],
  autopilotRoutes: [
    { id: "TRIAL-PUZZLES-R-SPLIT-1", areaId: SPLIT, targetLabel: "分水闸", targetMarkerId: `${SPLIT}-GATE`, waypoints: [{ x: 420, y: 402, tolerance: 4 }, { x: 420, y: 236, tolerance: 4 }, { x: 470, y: 232, tolerance: 4 }] },
    { id: "TRIAL-PUZZLES-R-SPLIT-2", areaId: SPLIT, targetLabel: "西边的挡板", targetMarkerId: `${SPLIT}-BOARD-WEST`, waypoints: [{ x: 336, y: 240, tolerance: 4 }] },
    { id: "TRIAL-PUZZLES-R-SPLIT-3", areaId: SPLIT, targetLabel: "东边的挡板", targetMarkerId: `${SPLIT}-BOARD-EAST`, waypoints: [{ x: 480, y: 260, tolerance: 4 }, { x: 624, y: 240, tolerance: 4 }] },
    { id: "TRIAL-PUZZLES-R-SPLIT-4", areaId: SPLIT, targetLabel: "下一间", targetMarkerId: `${SPLIT}-EXIT`, waypoints: [{ x: 700, y: 402, tolerance: 4 }, { x: 936, y: 402, tolerance: 6 }] },
    { id: "TRIAL-PUZZLES-R-LEVEL-1", areaId: LEVEL, targetLabel: "西岸水轮", targetMarkerId: `${LEVEL}-WHEEL-WEST`, waypoints: [{ x: 48, y: 402, tolerance: 4 }, { x: 200, y: 402, tolerance: 4 }, { x: 260, y: 330, tolerance: 4 }] },
    { id: "TRIAL-PUZZLES-R-LEVEL-2", areaId: LEVEL, targetLabel: "对岸水轮", targetMarkerId: `${LEVEL}-WHEEL-EAST`, waypoints: [{ x: 270, y: 320, tolerance: 3 }, { x: 460, y: 320, tolerance: 3 }, { x: 480, y: 334, tolerance: 4 }] },
    { id: "TRIAL-PUZZLES-R-LEVEL-3", areaId: LEVEL, targetLabel: "出水口", targetMarkerId: `${LEVEL}-OUTLET`, waypoints: [{ x: 560, y: 220, tolerance: 3 }, { x: 780, y: 220, tolerance: 3 }, { x: 830, y: 230, tolerance: 4 }] },
  ],
  autopilotPlans: [
    {
      id: "TRIAL-PUZZLES-P-SPLIT",
      areaId: SPLIT,
      next: "TRIAL-PUZZLES-P-LEVEL",
      steps: [
        { kind: "walk", routeId: "TRIAL-PUZZLES-R-SPLIT-1" },
        { kind: "operate", targetId: `${SPLIT}-GATE`, to: 1 },
        { kind: "walk", routeId: "TRIAL-PUZZLES-R-SPLIT-2" },
        { kind: "operate", targetId: `${SPLIT}-BOARD-WEST`, to: 1 },
        { kind: "walk", routeId: "TRIAL-PUZZLES-R-SPLIT-3" },
        { kind: "operate", targetId: `${SPLIT}-BOARD-EAST`, to: 1 },
        { kind: "walk", routeId: "TRIAL-PUZZLES-R-SPLIT-4", untilStage: "puzzle_level" },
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
