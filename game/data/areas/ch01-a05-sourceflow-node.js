/**
 * @module data/areas/ch01-a05-sourceflow-node
 * Responsibility: layout of chapter 1 area CH01-A05 (the source node chamber of the old waterway
 *   ruins), drawn by the program.
 * Owns state: none (static content; frozen by app/ at startup).
 * Public API: AREA_CH01_A05
 * Depends on: none (look: how render/ruins-layer draws an item)
 *
 * Source: design/03-level-design/chapter-01/areas/05-sourceflow-node.md and work order 0037. Same units
 * as A01-A04 (960x540, one screen). Coordinates are greybox values.
 * Layout: entry on the west edge (from A04, reachable only with the diversion aligned); the walkway runs
 * east past the node, which stands on its plinth just north of the walkway (CH01-E007). The diverted flow
 * arrives from the west along the inflow channel and ends at the node; once the node is stabilized the
 * water continues along the existing outflow channel to the east and the facility lamps light up (local
 * feedback only, drawn from the real flags). The upstream channel to the north stays dry: the upstream
 * anomaly remains. The east exit leads back to the village along the restored waterway.
 */
export const AREA_CH01_A05 = {
  id: "CH01-A05",
  order: "A05",
  name: "A05 源流节点",
  width: 960,
  height: 540,
  ground: "ruins",
  backdrop: "scene.sourceflow-node",
  // Not solid; purely visual, drawn in this order. Water and lamps follow real flags (0037 item 4).
  decor: [
    { kind: "ruinfloor", x: 300, y: 120, w: 360, h: 300, label: "" },
    { kind: "label", x: 380, y: 126, w: 0, h: 0, label: "节点空间" },
    // Upstream channel: dry in chapter 1 (the node restores only a local loop).
    { kind: "channel", x: 470, y: 0, w: 20, h: 178, label: "" },
    { kind: "label", x: 560, y: 30, w: 0, h: 0, label: "上游水道（仍干涸）" },
    { kind: "channel", x: 0, y: 188, w: 462, h: 24, label: "" },
    { kind: "water", x: 0, y: 196, w: 462, h: 8, label: "", showWhenFlag: "ch01_diversion_aligned" },
    { kind: "channel", x: 498, y: 188, w: 462, h: 24, label: "" },
    { kind: "water", x: 498, y: 196, w: 462, h: 8, label: "", showWhenFlag: "ch01_node_stabilized", appearFrom: "west", appearMs: 1800, appearDelayMs: 700 },
    { kind: "label", x: 780, y: 160, w: 0, h: 0, label: "局部水流恢复", showWhenFlag: "ch01_node_stabilized" },
    // Last, beside the water: damp ground and the first green.
    { kind: "damp", x: 520, y: 212, w: 400, h: 8, label: "", showWhenFlag: "ch01_node_stabilized", appearMs: 1200, appearDelayMs: 2500 },
    { kind: "sprouts", x: 552, y: 212, w: 364, h: 14, points: [[566, 222], [690, 224], [724, 221], [838, 223], [902, 221]], showWhenFlag: "ch01_node_stabilized", appearMs: 1500, appearDelayMs: 3300 },
    { kind: "label", x: 780, y: 160, w: 0, h: 0, label: "出水渠干涸", hideWhenFlag: "ch01_node_stabilized" },
    { kind: "ruin", look: "walkway", x: 0, y: 260, w: 960, h: 24, label: "" },
    // Facility lamps around the node: dark until the node is stabilized; the lit ones then come up over them.
    { kind: "ruin", look: "lamp", x: 380, y: 320, w: 12, h: 12, label: "" },
    { kind: "ruin", look: "lamp", x: 568, y: 320, w: 12, h: 12, label: "" },
    { kind: "nodeglow", look: "lampLit", x: 380, y: 320, w: 12, h: 12, label: "", showWhenFlag: "ch01_node_stabilized", appearMs: 500 },
    { kind: "nodeglow", look: "lampLit", x: 568, y: 320, w: 12, h: 12, label: "", showWhenFlag: "ch01_node_stabilized", appearMs: 500 },
  ],
  // What the perceive action shows (rules/perception). The upstream channel hardly answers, before and after.
  waterways: {
    near: { x: 0, y: 120, w: 960, h: 300 },
    paths: [
      { points: [[4, 200], [440, 200]], end: "flows", hideWhenFlag: "ch01_node_stabilized" },
      { points: [[440, 200], [480, 204]], end: "swirls", hideWhenFlag: "ch01_node_stabilized" },
      { points: [[4, 200], [956, 200]], end: "flows", showWhenFlag: "ch01_node_stabilized" },
      { points: [[480, 8], [480, 150]], end: "still", showWhenFlag: "ch01_node_stabilized" },
    ],
  },
  obstacles: [
    { id: "node-plinth", kind: "ruin", look: "block", x: 462, y: 178, w: 36, h: 52 },
    { id: "chamber-wall-north-west", kind: "ruin", x: 300, y: 106, w: 160, h: 14 },
    { id: "chamber-wall-north-east", kind: "ruin", x: 500, y: 106, w: 160, h: 14 },
    { id: "chamber-wall-south", kind: "ruin", x: 300, y: 420, w: 360, h: 14 },
    { id: "rubble-01", kind: "rock", x: 120, y: 360, w: 40, h: 26 },
    { id: "rubble-02", kind: "rock", x: 820, y: 340, w: 36, h: 24 },
  ],
  markers: [
    { id: "CH01-A05-NODE", kind: "node", turnsWith: "ch01_node_stabilized", x: 480, y: 240, label: "源流节点" },
    { id: "CH01-A05-EXIT-RETURN", kind: "exit", x: 944, y: 272, label: "沿水道小路返回村庄" },
  ],
  exits: [
    {
      id: "CH01-A05-EXIT-RETURN",
      markerId: "CH01-A05-EXIT-RETURN",
      trigger: { x: 928, y: 252, w: 32, h: 40 },
      requiresFlags: ["ch01_node_stabilized"],
      refusalHints: [{ flag: "ch01_node_stabilized", text: "节点还没有恢复，现在离开还太早。" }],
      onReach: {
        stage: "village_return",
        objectiveId: "CH01-OBJ-TALK-EVE-END",
        startQuests: ["CH01-Q005"],
        transition: { areaId: "CH01-A06", position: { x: 822, y: 46 }, facing: "south" },
      },
    },
  ],
};
