/**
 * @module data/areas/ch04-a02-repairers-camp
 * Responsibility: layout of chapter 4 area CH04-A02, the camp where people wait for the core to bring their water back.
 * Owns state: none (static content).
 * Public API: AREA_CH04_A02
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-04/chapter-04-master-v1.0.md sections 2, 3 and 6. Drawn by the program
 * (render/ruins-layer, render/core-looks) until there is a picture. Tents stand in an old hall below the mountain, round
 * one bucket that is nearly empty. Its trough comes from the works in the east. Nobody fights here.
 */
const TALKED = "ch04_waiting_talked";
const STEADY = "ch04_outer_steady";
const SHORTCUT = "ch04_shortcut_open";
const look = (name, x, y, w, h, more = {}) => ({ kind: name, x, y, w, h, label: "", ...more });
const wall = (id, x, y, w, h, more = {}) => ({ id, kind: "ruin", x, y, w, h, ...more });
const tent = (id, x, y) => wall(id, x, y, 116, 74, { look: "tent" });

export const AREA_CH04_A02 = {
  id: "CH04-A02",
  order: "A02",
  name: "修复团体营地",
  width: 960,
  height: 540,
  ground: "ruins",
  backdrop: "scene.repairers-camp",
  mapRoad: [[0, 300], [960, 300]],
  decor: [
    look("ruinfloor", 0, 60, 910, 420),
    look("walkway", 0, 286, 960, 28),
    // The trough from the works ends above the bucket.
    look("channel", 596, 190, 364, 20),
    look("oldwater", 600, 188, 306, 24, { hideWhenFlag: STEADY }),
    look("water", 588, 196, 372, 8, { flow: "west", showWhenFlag: STEADY }),
    look("waterBucket", 546, 176, 48, 48, { level: 0.15, hideWhenFlag: STEADY }),
    look("waterBucket", 546, 176, 48, 48, { level: 0.9, showWhenFlag: STEADY }),
    { kind: "label", look: "none", x: 570, y: 152, w: 0, h: 0, label: "水桶" },
    // The merchant's cloth.
    look("landing", 366, 394, 60, 14),
  ],
  obstacles: [
    wall("wall-north", 0, 46, 960, 14),
    wall("wall-south-west", 0, 480, 570, 14),
    // The door from the hall of the guardian: it opens from the other side.
    { id: "south-door", kind: "gate", x: 570, y: 480, w: 60, h: 14, openWhenFlag: SHORTCUT },
    wall("wall-south-east", 630, 480, 330, 14),
    wall("wall-west-north", 0, 60, 14, 200),
    wall("wall-west-south", 0, 340, 14, 140),
    wall("wall-east-north", 910, 60, 14, 200),
    { id: "east-gate", kind: "gate", x: 910, y: 260, w: 14, h: 80, openWhenFlag: TALKED },
    wall("wall-east-south", 910, 340, 14, 140),
    tent("tent-01", 60, 78),
    tent("tent-02", 206, 70),
    tent("tent-03", 90, 384),
    tent("tent-04", 740, 380),
    wall("bucket", 546, 176, 48, 48, { look: "none" }),
    // Those who have no strength to stand, in the order they came.
    wall("waiting-row", 380, 180, 120, 30, { look: "sittingPeople" }),
  ],
  markers: [
    { id: "CH04-A02-WAITING", kind: "npc", x: 516, y: 244, label: "等水的人", clothes: "worn" },
    // Another one from the same place, who asks for something once the first has been heard.
    { id: "CH04-A02-ASKS", kind: "npc", x: 446, y: 244, label: "等水的人", clothes: "plain", showWhenFlag: TALKED, hideWhenFlag: "ch04_name_carved" },
    { id: "CH04-A02-THANKS", kind: "npc", x: 446, y: 244, label: "等水的人", clothes: "plain", showWhenFlag: "ch04_name_carved" },
    { id: "CH04-A02-REPAIRER", kind: "npc", x: 680, y: 244, label: "修复团体的人", clothes: "repairer" },
    { id: "CH04-A02-MERCHANT", kind: "npc", x: 330, y: 392, label: "换货的人", clothes: "trader" },
    { id: "CH04-A02-LETTER", kind: "clue", x: 396, y: 412, label: "伊芙的信", labelBelow: true },
    { id: "CH04-A02-EXIT-WEST", kind: "exit", facing: "west", x: 16, y: 300, label: "中央核心外围" },
    { id: "CH04-A02-EXIT-SOUTH", kind: "exit", facing: "south", x: 600, y: 524, label: "守护室", showWhenFlag: SHORTCUT },
    { id: "CH04-A02-EXIT-EAST", kind: "exit", x: 944, y: 300, label: "外围维护区" },
  ],
  closedWays: [{ id: "CH04-A02-DOOR", trigger: { x: 874, y: 256, w: 36, h: 88 }, flag: TALKED, text: "先和等水的人谈谈。" }],
  exits: [
    { id: "CH04-A02-EXIT-WEST", markerId: "CH04-A02-EXIT-WEST", trigger: { x: 0, y: 260, w: 16, h: 80 }, onReach: { transition: { areaId: "CH04-A01", position: { x: 934, y: 300 }, facing: "west" } } },
    { id: "CH04-A02-EXIT-SOUTH", markerId: "CH04-A02-EXIT-SOUTH", trigger: { x: 570, y: 516, w: 60, h: 24 }, requiresFlags: [SHORTCUT], onReach: { transition: { areaId: "CH04-A05", position: { x: 100, y: 310 }, facing: "east" } } },
    {
      id: "CH04-A02-EXIT-EAST",
      markerId: "CH04-A02-EXIT-EAST",
      trigger: { x: 936, y: 260, w: 24, h: 80 },
      requiresFlags: [TALKED],
      onReach: { stage: "ch04_upkeep", objectiveId: "CH04-OBJ-UPKEEP", transition: { areaId: "CH04-A03", position: { x: 30, y: 300 }, facing: "east" } },
    },
  ],
};
