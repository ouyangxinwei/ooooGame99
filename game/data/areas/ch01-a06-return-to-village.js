/**
 * @module data/areas/ch01-a06-return-to-village
 * Responsibility: return-village differences for chapter 1.
 * Owns state: none (static content).
 * Public API: AREA_CH01_A06
 * Depends on: none
 *
 * The app assembles the village obstacles and base decor from A01. Coordinates are greybox units.
 */
export const AREA_CH01_A06 = {
  id: "CH01-A06",
  order: "A06",
  name: "A06 返回村庄",
  width: 960,
  height: 540,
  ground: "village",
  decor: [
    { kind: "water", x: 600, y: 395, w: 80, h: 8, label: "", showWhenFlag: "ch01_node_stabilized" },
    { kind: "water", x: 720, y: 395, w: 240, h: 8, label: "", showWhenFlag: "ch01_node_stabilized" },
    { kind: "label", x: 620, y: 365, w: 0, h: 0, label: "支渠有水，居民可以取水", showWhenFlag: "ch01_node_stabilized" },
    { kind: "label", x: 790, y: 35, w: 0, h: 0, label: "上游水量仍不足" },
    { kind: "label", x: 815, y: 150, w: 0, h: 0, label: "沿恢复的水道旁小路返回" },
  ],
  markers: [
    { id: "CH01-A06-NPC-EVE", kind: "npc", x: 548, y: 262, label: "伊芙" },
    { id: "CH01-A06-DIRECTION", kind: "clue", x: 45, y: 315, label: "沿旧水路前往古代城市" },
    { id: "CH01-A06-EXIT-UPSTREAM", kind: "exit", x: 16, y: 315, label: "前往上游" },
  ],
  exits: [
    {
      id: "CH01-A06-EXIT-UPSTREAM",
      markerId: "CH01-A06-EXIT-UPSTREAM",
      trigger: { x: 8, y: 299, w: 16, h: 32 },
      requiresFlags: ["ch01_completed"],
      onReach: { stage: "chapter_complete", objectiveId: "CH01-OBJ-CHAPTER-DONE" },
    },
  ],
};
