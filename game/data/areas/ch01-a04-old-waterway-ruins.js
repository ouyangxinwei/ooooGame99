/**
 * @module data/areas/ch01-a04-old-waterway-ruins
 * Responsibility: layout of chapter 1 area CH01-A04 (old waterway ruins: entrance maintenance
 *   room and diversion channel), drawn by the program.
 * Owns state: none (static content; frozen by app/ at startup).
 * Public API: AREA_CH01_A04
 * Depends on: none (look: how render/ruins-layer draws an item)
 *
 * Source: design/03-level-design/chapter-01/areas/04-old-waterway-ruins.md and work order 0037. Same
 * units as A01-A03 (960x540, one screen). Coordinates are greybox values.
 * Layout: entry on the west edge (from the A03 exit) into the maintenance room; the source core stands on
 * a plinth at the north side of the room (CH01-E003, first perception, skippable). The walkway runs east
 * over the waste branch of the channel; the diversion valve stands south of the walkway, linked by a drawn
 * cable to the sluice gate that closes the walkway between two walls further east. A faint flow comes
 * down the upstream channel from the north edge: before CH01-E006 it runs into the waste branch to the
 * south, afterwards into the branch leading east to the node (A05). Decor with showWhenFlag/hideWhenFlag
 * (0037 item 4) draws the water from the real ch01_diversion_aligned flag; the sluice gate opens on the
 * same flag. No water is created: only the direction of the existing faint flow changes.
 * Optional maintenance side room (0058-0061, layout from 0084/0086 checked against this map): tool tray
 * and positioning mechanism north of the walkway, sealed cabinet south of it. Their pictures are plain
 * decor groups switched by the three side-room flags; none is solid and none touches the walkway
 * (y 258-282), the core plinth, the valve, the gate, the walls or the exit.
 */
export const AREA_CH01_A04 = {
  id: "CH01-A04",
  order: "A04",
  name: "A04 旧水道遗迹",
  width: 960,
  height: 540,
  // Ground tone of the ruins (render only).
  ground: "ruins",
  backdrop: "scene.old-waterway-ruins",
  // Not solid; purely visual, drawn in this order.
  decor: [
    { kind: "ruinfloor", x: 16, y: 150, w: 400, h: 240, label: "入口维护室" },
    // Upstream channel from the north edge with the faint flow that is always there.
    { kind: "channel", x: 620, y: 0, w: 24, h: 212, label: "" },
    { kind: "water", x: 628, y: 0, w: 8, h: 204, label: "" },
    // Waste branch to the south: carries the flow until the diversion is aligned.
    { kind: "channel", x: 620, y: 212, w: 24, h: 328, label: "" },
    { kind: "water", x: 628, y: 204, w: 8, h: 336, label: "", hideWhenFlag: "ch01_diversion_aligned", leaveTo: "south", leaveMs: 1500 },
    // Branch to the node (east): dry until the diversion is aligned.
    { kind: "channel", x: 644, y: 188, w: 316, h: 24, label: "" },
    { kind: "water", x: 636, y: 196, w: 324, h: 8, label: "", showWhenFlag: "ch01_diversion_aligned", appearFrom: "west", appearMs: 1600, appearDelayMs: 500 },
    // The branch board (E020): blocks the branch short of the sluice gate until it is raised.
    { kind: "gate", look: "board", x: 686, y: 182, w: 8, h: 36, label: "", hideWhenFlag: "ch01_a04_branch_board_raised" },
    { kind: "gate", look: "board", x: 686, y: 158, w: 8, h: 26, label: "", showWhenFlag: "ch01_a04_branch_board_raised", appearFrom: "south", appearMs: 400 },
    { kind: "label", x: 686, y: 460, w: 0, h: 0, label: "水流流入废弃支渠", hideWhenFlag: "ch01_diversion_aligned" },
    { kind: "label", x: 870, y: 160, w: 0, h: 0, label: "水流导向节点", showWhenFlag: "ch01_diversion_aligned" },
    // The walkway, drawn over the channel where it crosses it (a small bridge).
    { kind: "ruin", look: "walkway", x: 0, y: 258, w: 960, h: 24, label: "" },
    // The stone the valve stands on.
    { kind: "facility", x: 549, y: 364, w: 22, h: 12, label: "" },
    // Cable from the valve to the sluice gate: shows which mechanism moves which obstacle.
    { kind: "cable", x: 570, y: 372, w: 202, h: 3, label: "" },
    { kind: "cable", x: 769, y: 286, w: 3, h: 89, label: "" },
    // Tool tray (E015): light tray with two slots; the orange pin lies in the lower slot until taken.
    { kind: "facility", x: 76, y: 178, w: 64, h: 36, label: "" },
    { kind: "channel", x: 84, y: 186, w: 48, h: 6, label: "" },
    { kind: "channel", x: 84, y: 200, w: 48, h: 6, label: "" },
    { kind: "cable", look: "pin", x: 90, y: 201, w: 30, h: 4, label: "", hideWhenFlag: "ch01_a04_limit_pin_obtained" },
    // Positioning mechanism (E016): base with an empty slot and a loose, offset catch; once locked the
    // pin sits in the slot and the catch lines up with the base.
    { kind: "ruin", look: "block", x: 304, y: 178, w: 64, h: 36, label: "" },
    { kind: "gate", look: "slot", x: 330, y: 182, w: 12, h: 28, label: "" },
    { kind: "rock", look: "catch", x: 348, y: 176, w: 14, h: 24, label: "", hideWhenFlag: "ch01_a04_positioning_mechanism_locked" },
    { kind: "rock", look: "catch", x: 346, y: 184, w: 14, h: 24, label: "", showWhenFlag: "ch01_a04_positioning_mechanism_locked" },
    { kind: "cable", look: "pin", x: 334, y: 184, w: 4, h: 24, label: "", showWhenFlag: "ch01_a04_positioning_mechanism_locked" },
    // Sealed cabinet (E017): larger dark body. Drawn in order: open interior and swung door (after E016),
    // the record inside (until E017), then the closed door on top (until E016).
    { kind: "gate", x: 78, y: 298, w: 60, h: 50, label: "" },
    { kind: "ruinfloor", x: 84, y: 304, w: 48, h: 38, label: "", showWhenFlag: "ch01_a04_positioning_mechanism_locked" },
    { kind: "log", x: 138, y: 300, w: 10, h: 46, label: "", showWhenFlag: "ch01_a04_positioning_mechanism_locked" },
    { kind: "clue", x: 98, y: 314, w: 20, h: 16, label: "", hideWhenFlag: "ch01_a04_maintenance_record_found" },
    { kind: "log", x: 82, y: 302, w: 52, h: 42, label: "", hideWhenFlag: "ch01_a04_positioning_mechanism_locked" },
  ],
  // The valve worked while the board is down: the water reaches the board and falls back.
  refusalFlows: [{ eventId: "CH01-E006", kind: "water", x: 636, y: 196, w: 50, h: 8, from: "west", ms: 2400 }],
  // What the perceive action shows (rules/perception): where the water goes, and where it no longer does.
  waterways: {
    near: { x: 540, y: 140, w: 420, h: 400 },
    paths: [
      { points: [[632, 4], [632, 536]], end: "flows", hideWhenFlag: "ch01_diversion_aligned" },
      { points: [[646, 200], [684, 200]], end: "broken", hideWhenFlag: "ch01_a04_branch_board_raised" },
      { points: [[646, 200], [952, 200]], end: "still", showWhenFlag: "ch01_a04_branch_board_raised", hideWhenFlag: "ch01_diversion_aligned" },
      { points: [[632, 4], [632, 200], [956, 200]], end: "flows", showWhenFlag: "ch01_diversion_aligned" },
    ],
  },
  // Kept free for the guardian fight (CH01-ENC-GUARDIAN).
  reservedSpaces: [{ id: "CH01-A04-ENCOUNTER-SPACE", x: 420, y: 150, w: 134, h: 240 }],
  obstacles: [
    // Opens when CH01-E006 sets ch01_diversion_aligned (0037 item 3).
    { id: "CH01-A04-SLUICE", kind: "gate", x: 760, y: 254, w: 24, h: 32, openWhenFlag: "ch01_diversion_aligned" },
    // Walls on both sides of the sluice gate: the gate is the only way east.
    { id: "wall-north", kind: "ruin", x: 740, y: 0, w: 60, h: 254 },
    { id: "wall-south", kind: "ruin", x: 740, y: 286, w: 60, h: 254 },
    { id: "core-plinth", kind: "ruin", look: "block", x: 226, y: 178, w: 28, h: 20 },
    { id: "room-wall-north", kind: "ruin", x: 0, y: 136, w: 416, h: 14 },
    { id: "room-wall-south", kind: "ruin", x: 0, y: 390, w: 416, h: 14 },
    { id: "rubble-01", kind: "rock", x: 300, y: 330, w: 34, h: 24 },
    { id: "rubble-02", kind: "rock", x: 460, y: 110, w: 40, h: 26 },
    { id: "rubble-03", kind: "rock", x: 676, y: 430, w: 36, h: 24 },
    { id: "rubble-04", kind: "rock", x: 860, y: 380, w: 40, h: 28 },
  ],
  markers: [
    { id: "CH01-A04-CORE", kind: "core", x: 240, y: 204, label: "源流核心" },
    { id: "CH01-A04-VALVE", kind: "lever", x: 560, y: 364, label: "导流阀" },
    { id: "CH01-A04-BRANCH-BOARD", kind: "lever", x: 690, y: 228, label: "支渠挡板", labelBelow: true },
    // Where the guardian stands once it has stopped: beside the hall, away from both devices.
    { id: "CH01-A04-GUARDIAN", kind: "guardian", x: 480, y: 440, label: "停下的守护者", showWhenFlag: "ch01_a04_guardian_stopped" },
    // 0058-0060 side room markers: 34 from the walkway centre (y 270) for the tray and the mechanism.
    { id: "CH01-A04-TOOL-TRAY", kind: "clue", x: 108, y: 236, label: "工具托盘" },
    { id: "CH01-A04-POSITIONING-LOCK", kind: "socket", x: 336, y: 236, label: "定位机构" },
    { id: "CH01-A04-SEALED-CABINET", kind: "clue", x: 108, y: 372, label: "封存柜" },
    { id: "CH01-A04-EXIT-NODE", kind: "exit", x: 944, y: 270, label: "通往源流节点" },
  ],
  exits: [
    {
      id: "CH01-A04-EXIT-NODE",
      markerId: "CH01-A04-EXIT-NODE",
      trigger: { x: 928, y: 250, w: 32, h: 40 },
      // 0037 section 13.2: the only gameplay condition of the node is a working diversion (CH01-E006).
      requiresFlags: ["ch01_diversion_aligned"],
      // 0037 section 15: CH01-Q004 starts when entering A05.
      onReach: {
        stage: "source_node",
        objectiveId: "CH01-OBJ-RESTORE-NODE",
        startQuests: ["CH01-Q004"],
        transition: { areaId: "CH01-A05", position: { x: 30, y: 272 }, facing: "east" },
      },
    },
  ],
};
