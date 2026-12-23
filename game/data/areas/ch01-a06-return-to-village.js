/**
 * @module data/areas/ch01-a06-return-to-village
 * Responsibility: return-village differences for chapter 1.
 * Owns state: none (static content).
 * Public API: AREA_CH01_A06
 * Depends on: none
 *
 * The app assembles the village obstacles and base decor from A01. Coordinates follow A01 (0123).
 */
export const AREA_CH01_A06 = {
  id: "CH01-A06",
  order: "A06",
  name: "A06 返回村庄",
  width: 960,
  height: 540,
  ground: "village",
  backdrop: "scene.village",
  // Drawn over the village picture only (0124): what the restored water changed, traced from the
  // picture. The greybox shows the same facts through decor. Purely visual.
  backdropDecor: [
    // Shallow water in the canal bed on both sides of the bridge; the bed still shows through.
    {
      kind: "shallowwater",
      showWhenFlag: "ch01_node_stabilized",
      points: [
        [0, 403], [70, 406], [130, 410], [225, 412], [260, 415], [340, 417], [371, 418], [363, 432], [355, 434],
        [355, 447], [330, 451], [290, 450], [262, 449], [200, 450], [150, 447], [100, 443], [46, 441], [42, 434], [24, 425], [15, 413], [0, 411],
      ],
    },
    {
      kind: "shallowwater",
      showWhenFlag: "ch01_node_stabilized",
      points: [[464, 420], [500, 422], [645, 422], [652, 426], [654, 455], [484, 456], [480, 451], [470, 449], [457, 451], [457, 437]],
    },
    {
      kind: "fullbuckets",
      showWhenFlag: "ch01_node_stabilized",
      points: [[201, 204], [212, 211], [232, 221], [248, 226], [264, 230], [281, 234], [299, 237], [319, 240], [340, 238], [360, 237]],
    },
    // New shoots beside the withered crops: a relief, not a recovery.
    {
      kind: "sprouts",
      showWhenFlag: "ch01_node_stabilized",
      points: [
        [744, 404], [768, 405], [796, 406], [827, 406], [856, 406], [884, 405], [772, 425], [896, 448], [912, 427],
        [750, 470], [775, 471], [804, 471], [839, 471], [869, 471], [925, 470],
      ],
    },
    { kind: "label", x: 812, y: 366, label: "农田暂时缓解", showWhenFlag: "ch01_node_stabilized" },
  ],
  // The crops of the shared village once the node is restored: the same places, looking different.
  changedDecor: { field: { flag: "ch01_node_stabilized", kind: "recoveredfield", label: "农田暂时缓解" } },
  decor: [
    { kind: "water", x: 0, y: 418, w: 370, h: 16, label: "", showWhenFlag: "ch01_node_stabilized" },
    { kind: "water", x: 456, y: 426, w: 202, h: 16, label: "", showWhenFlag: "ch01_node_stabilized" },
    { kind: "label", x: 515, y: 362, w: 0, h: 0, label: "支渠有水，居民可以取水", showWhenFlag: "ch01_node_stabilized" },
    { kind: "label", x: 290, y: 256, w: 0, h: 0, label: "居民取水", showWhenFlag: "ch01_node_stabilized" },
    { kind: "label", x: 735, y: 82, w: 0, h: 0, label: "上游水量仍不足" },
  ],
  markers: [
    { id: "CH01-A06-NPC-EVE", kind: "npc", sprite: "npc.eve", x: 540, y: 338, label: "伊芙" },
    // On the canal's edge, beside the way to Eve: how much higher the water once stood.
    { id: "CH01-A06-WATERLINE", kind: "clue", trace: "waterline", labelBelow: true, x: 620, y: 380, label: "水渠边的水痕" },
    { id: "CH01-A06-DIRECTION", kind: "clue", trace: "sign", x: 846, y: 124, label: "沿旧水路前往古代城市" },
    { id: "CH01-A06-EXIT-UPSTREAM", kind: "exit", facing: "north", labelBelow: true, x: 822, y: 24, label: "前往上游" },
  ],
  exits: [
    {
      id: "CH01-A06-EXIT-UPSTREAM",
      markerId: "CH01-A06-EXIT-UPSTREAM",
      // The way upstream is the way the player first left the village; they arrive just south of it.
      trigger: { x: 802, y: 8, w: 44, h: 20 },
      requiresFlags: ["ch01_completed"],
      refusalHints: [
        { flag: "ch01_epilogue_talk_done", text: "先和伊芙确认村里的情况。" },
        { flag: "ch01_completed", text: "先看看路边的方向标记。" },
      ],
      onReach: { stage: "chapter_complete", objectiveId: "CH01-OBJ-CHAPTER-DONE" },
    },
    {
      // 0186: by the button at the end of the chapter, not by walking; also for saves made after the direction sign.
      id: "CH01-A06-NEXT-CHAPTER",
      nextChapter: true,
      requiresFlags: ["ch01_completed"],
      onReach: {
        stage: "ch02_road",
        objectiveId: "CH02-OBJ-ROAD",
        startQuests: ["CH02-Q001"],
        transition: { areaId: "CH02-A01", position: { x: 60, y: 300 }, facing: "east", checkpointId: "CH02-CP01" },
      },
    },
  ],
};
