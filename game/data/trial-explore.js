/**
 * @module data/trial-explore
 * Responsibility: the place where a commission, a hidden place, a shortcut and walking back are tried (0184):
 *   ?trial=explore, two areas the player can walk to and fro between.
 * Owns state: none (static content).
 * Public API: TRIAL_EXPLORE
 * Depends on: none (how a commission is written: rules/commissions)
 *
 * They are used in the game from chapter 2 on (gameplay decisions section 4.4); this place and its people are not the
 * design of anything there. Nothing here is needed to reach the end in the east.
 */
const FIELD = "TRIAL-EXPLORE-FIELD";
const CANAL = "TRIAL-EXPLORE-CANAL";
const OPEN = "trial_explore_sluice_open";
const TAKEN = "trial_explore_commission_taken";
const FOUND = "trial_explore_room_found";
const UNBARRED = "trial_explore_door_open";
const BY_ROAD = { y: 240, h: 60 };

const rock = (id, x, y, w, h, more = {}) => ({ id, kind: "rock", x, y, w, h, ...more });
const water = (x, y, w, h, more) => ({ kind: "water", x, y, w, h, label: "", ...more });
/** The door in the north wall, left at x; the same flag opens it on both sides. */
const doorAt = (x) => ({ id: "door", kind: "gate", x, y: 26, w: 48, h: 22, openWhenFlag: UNBARRED });
const doorWay = (areaId, x, to, position) => ({
  id: `${areaId}-DOOR`,
  markerId: `${areaId}-DOOR`,
  trigger: { x: x + 4, y: 0, w: 40, h: 24 },
  requiresFlags: [UNBARRED],
  onReach: { transition: { areaId: to, position, facing: "south" } },
});
const person = (name, eventId) => ({ id: `TRIAL-EXPLORE-NPC-${name}`, kind: "npc", name: "看菜地的人", areaId: FIELD, markerId: `${FIELD}-${name}`, interactRadius: 40, eventId, repeats: true });
const thing = (areaId, name, kind, label, eventId, more = {}) => ({ id: `TRIAL-EXPLORE-${name}`, kind, name: label, areaId, markerId: `${areaId}-${name}`, interactRadius: 40, eventId, ...more });
const talk = (id, speaker, ...lines) => ({ id, style: "dialogue", lines: lines.map((text) => ({ speaker, text })) });
const seen = (id, ...lines) => ({ id, style: "observation", lines: lines.map((text) => ({ speaker: "岚", text })) });
const route = (id, areaId, targetMarkerId, targetLabel, points) => ({ id: `TRIAL-EXPLORE-${id}`, areaId, targetMarkerId, targetLabel, waypoints: points.map(([x, y]) => ({ x, y, tolerance: 4 })) });
const walk = (id, more = {}) => ({ kind: "walk", routeId: `TRIAL-EXPLORE-${id}`, ...more });
const act = (targetId, eventId, more = {}) => ({ kind: "interact", targetId: `TRIAL-EXPLORE-${targetId}`, eventId: `TRIAL-EXPLORE-${eventId}`, ...more });

export const TRIAL_EXPLORE = {
  config: {
    startCheckpointId: "TRIAL-EXPLORE-CP1",
    startObjectiveId: "TRIAL-EXPLORE-OBJ-EAST",
    // Known from the start: it makes the clue to the hidden room plainer.
    perception: { learnedFlag: "trial_explore_can_perceive", showSteps: 180 },
  },
  areas: [
    {
      id: FIELD,
      order: "试玩",
      name: "试玩探索：菜地",
      width: 960,
      height: 540,
      mapRoad: [[0, 270], [540, 270], [540, 160], [606, 160], [660, 270], [960, 270]],
      decor: [
        { kind: "trail", x: 0, y: 258, w: 960, h: 24, label: "" },
        { kind: "sidepath", x: 62, y: 48, w: 16, h: 210, label: "" },
        { kind: "creek", x: 330, y: 428, w: 630, h: 24, label: "" },
        { kind: "field", x: 150, y: 372, w: 180, h: 110, label: "干裂的菜地", hideWhenFlag: OPEN },
        { kind: "recoveredfield", x: 150, y: 372, w: 180, h: 110, label: "湿润的菜地", showWhenFlag: OPEN },
        water(330, 435, 630, 10, { showWhenFlag: OPEN, flow: "west", appearFrom: "east", appearMs: 900 }),
        { kind: "sprouts", x: 150, y: 372, w: 180, h: 110, points: [[172, 410], [204, 430], [236, 412], [268, 434], [300, 414], [188, 462], [222, 466], [284, 464]], showWhenFlag: OPEN, appearMs: 900, appearDelayMs: 900 },
      ],
      obstacles: [
        rock("north-west", 0, 0, 46, 48),
        rock("north-east", 94, 0, 866, 48),
        doorAt(46),
        rock("ridge", 560, 190, 26, 200),
        { id: "tree-01", kind: "tree", x: 380, y: 120, w: 40, h: 40 },
        { id: "tree-02", kind: "tree", x: 760, y: 340, w: 40, h: 40 },
      ],
      markers: [
        { id: `${FIELD}-ASKS`, kind: "npc", x: 230, y: 340, label: "看菜地的人", hideWhenFlag: OPEN },
        { id: `${FIELD}-THANKS`, kind: "npc", x: 230, y: 340, label: "看菜地的人", showWhenFlag: OPEN },
        { id: `${FIELD}-BAR`, kind: "clue", x: 70, y: 58, label: "关着的木门", hideWhenFlag: UNBARRED },
        { id: `${FIELD}-DOOR`, kind: "exit", facing: "north", x: 70, y: 14, label: "", showWhenFlag: UNBARRED },
        { id: `${FIELD}-EAST`, kind: "exit", x: 944, y: 270, label: "旧渠" },
      ],
      exits: [
        {
          id: `${FIELD}-EAST`,
          markerId: `${FIELD}-EAST`,
          trigger: { x: 936, w: 24, ...BY_ROAD },
          onReach: { stage: "explore_canal", objectiveId: "TRIAL-EXPLORE-OBJ-END", transition: { areaId: CANAL, position: { x: 44, y: 270 }, facing: "east" } },
        },
        doorWay(FIELD, 46, CANAL, { x: 880, y: 64 }),
      ],
    },
    {
      id: CANAL,
      order: "试玩",
      name: "试玩探索：旧渠",
      width: 960,
      height: 540,
      mapRoad: [[0, 270], [160, 270], [220, 156], [290, 156], [350, 270], [960, 270]],
      decor: [
        { kind: "trail", x: 0, y: 258, w: 960, h: 24, label: "" },
        { kind: "sidepath", x: 872, y: 48, w: 16, h: 210, label: "" },
        // Under the cover until the room is found.
        { kind: "yard", x: 420, y: 0, w: 180, h: 130, label: "" },
        { kind: "creek", x: 0, y: 428, w: 960, h: 24, label: "" },
        water(712, 435, 248, 10, { flow: "west" }),
        water(0, 435, 712, 10, { showWhenFlag: OPEN, flow: "west", appearFrom: "east", appearMs: 900 }),
        // The clue: a damp streak and green shoots at the foot of dry rock.
        { kind: "wetstone", x: 502, y: 130, w: 16, h: 30, label: "", hideWhenFlag: FOUND },
        { kind: "sprouts", x: 490, y: 132, w: 40, h: 16, points: [[494, 142], [502, 147], [518, 147], [527, 142]] },
      ],
      waterways: {
        near: { x: 380, y: 100, w: 260, h: 160 },
        paths: [{ points: [[510, 10], [510, 142]], end: "flows" }],
      },
      obstacles: [
        rock("north-a", 0, 0, 420, 48),
        rock("room-west", 390, 48, 30, 82),
        rock("room-east", 600, 48, 30, 82),
        rock("room-south-a", 420, 110, 70, 20),
        rock("room-south-b", 530, 110, 70, 20),
        rock("room-cover", 420, 0, 180, 110, { cover: true, openWhenFlag: FOUND }),
        rock("room-entrance", 490, 110, 40, 20, { cover: true, openWhenFlag: FOUND }),
        rock("north-b", 600, 0, 256, 48),
        rock("north-c", 904, 0, 56, 48),
        doorAt(856),
        rock("ridge", 240, 180, 26, 220),
      ],
      markers: [
        { id: `${CANAL}-CRACK`, kind: "clue", x: 510, y: 140, label: "渗水的石缝", hideWhenFlag: FOUND },
        { id: `${CANAL}-WALL`, kind: "clue", x: 510, y: 40, label: "刻字的石墙", showWhenFlag: FOUND },
        { id: `${CANAL}-SLUICE`, kind: "lever", x: 712, y: 420, label: "小闸门" },
        { id: `${CANAL}-LATCH`, kind: "lever", x: 926, y: 72, label: "门闩" },
        { id: `${CANAL}-DOOR`, kind: "exit", facing: "north", x: 880, y: 14, label: "", showWhenFlag: UNBARRED },
        { id: `${CANAL}-WEST`, kind: "exit", facing: "west", x: 14, y: 270, label: "菜地" },
        { id: `${CANAL}-EAST`, kind: "exit", x: 944, y: 270, label: "离开" },
      ],
      exits: [
        { id: `${CANAL}-WEST`, markerId: `${CANAL}-WEST`, trigger: { x: 0, w: 24, ...BY_ROAD }, onReach: { transition: { areaId: FIELD, position: { x: 916, y: 270 }, facing: "west" } } },
        doorWay(CANAL, 856, FIELD, { x: 70, y: 64 }),
        { id: `${CANAL}-EAST`, markerId: `${CANAL}-EAST`, trigger: { x: 936, w: 24, ...BY_ROAD }, onReach: { stage: "explore_done", objectiveId: "TRIAL-EXPLORE-OBJ-DONE" } },
      ],
    },
  ],
  stages: [
    { id: "explore_field", areaId: FIELD },
    // From here on the player walks to and fro.
    { id: "explore_canal", areaId: CANAL, alsoAreaIds: [FIELD] },
    { id: "explore_done", areaId: CANAL, result: true, alsoAreaIds: [FIELD] },
  ],
  flags: [
    { id: "trial_explore_can_perceive", label: "可以感知" },
    { id: TAKEN, label: "接下了委托" },
    { id: OPEN, label: "小闸门已打开" },
    { id: FOUND, label: "发现了石室" },
    { id: UNBARRED, label: "木门已打开" },
    { id: "trial_explore_thanked", label: "已经道过谢" },
  ],
  quests: [
    {
      id: "TRIAL-EXPLORE-Q1",
      name: "让菜地有水",
      initialStatus: "inactive",
      commission: {
        from: "看菜地的人",
        steps: [
          { eventId: "TRIAL-EXPLORE-E-SLUICE", label: "打开东边旧渠上的小闸门" },
          { eventId: "TRIAL-EXPLORE-E-THANKS", label: "回去告诉看菜地的人" },
        ],
      },
    },
  ],
  objectives: [
    { id: "TRIAL-EXPLORE-OBJ-EAST", label: "试玩：往东走，也可以四处看看" },
    { id: "TRIAL-EXPLORE-OBJ-END", label: "从东边离开，也可以走回去看看" },
    { id: "TRIAL-EXPLORE-OBJ-DONE", label: "试玩完成。重新开始可以再走一次。" },
  ],
  interactables: [
    person("ASKS", "TRIAL-EXPLORE-E-ASKS"),
    person("THANKS", "TRIAL-EXPLORE-E-THANKS"),
    thing(FIELD, "BAR", "observable", "关着的木门", "TRIAL-EXPLORE-E-BAR", { reviewUntilFlag: UNBARRED }),
    thing(CANAL, "CRACK", "observable", "渗水的石缝", "TRIAL-EXPLORE-E-CRACK", { reviewUntilFlag: FOUND }),
    thing(CANAL, "WALL", "observable", "刻字的石墙", "TRIAL-EXPLORE-E-WALL"),
    thing(CANAL, "SLUICE", "mechanism", "小闸门", "TRIAL-EXPLORE-E-SLUICE"),
    thing(CANAL, "LATCH", "mechanism", "门闩", "TRIAL-EXPLORE-E-LATCH"),
  ],
  events: [
    { id: "TRIAL-EXPLORE-E-START", kind: "area_enter", areaId: FIELD, onComplete: { setFlags: ["trial_explore_can_perceive"] } },
    {
      id: "TRIAL-EXPLORE-E-ASKS",
      kind: "npc_dialogue",
      targetId: "TRIAL-EXPLORE-NPC-ASKS",
      dialogueId: "TRIAL-EXPLORE-D-ASKS",
      dialogueVariants: [{ flag: TAKEN, dialogueId: "TRIAL-EXPLORE-D-WAITS" }],
      offers: true,
      onComplete: { setFlags: [TAKEN], startQuests: ["TRIAL-EXPLORE-Q1"] },
    },
    {
      id: "TRIAL-EXPLORE-E-THANKS",
      kind: "npc_dialogue",
      targetId: "TRIAL-EXPLORE-NPC-THANKS",
      dialogueId: "TRIAL-EXPLORE-D-THANKS",
      dialogueVariants: [{ flag: "trial_explore_thanked", dialogueId: "TRIAL-EXPLORE-D-LATER" }],
      requires: { quests: { "TRIAL-EXPLORE-Q1": "active" } },
      onComplete: { setFlags: ["trial_explore_thanked"], completeQuests: ["TRIAL-EXPLORE-Q1"] },
    },
    { id: "TRIAL-EXPLORE-E-BAR", kind: "observe", targetId: "TRIAL-EXPLORE-BAR", dialogueId: "TRIAL-EXPLORE-D-BAR" },
    { id: "TRIAL-EXPLORE-E-CRACK", kind: "observe", targetId: "TRIAL-EXPLORE-CRACK", dialogueId: "TRIAL-EXPLORE-D-CRACK", onComplete: { setFlags: [FOUND] } },
    { id: "TRIAL-EXPLORE-E-WALL", kind: "observe", targetId: "TRIAL-EXPLORE-WALL", dialogueId: "TRIAL-EXPLORE-D-WALL", requires: { flags: [FOUND] } },
    {
      id: "TRIAL-EXPLORE-E-SLUICE",
      kind: "operate",
      targetId: "TRIAL-EXPLORE-SLUICE",
      requires: { flags: [TAKEN] },
      refusalHints: [{ flag: TAKEN, text: "不知道水会流到哪里，先别动。西边菜地的人也许知道。" }],
      onComplete: { setFlags: [OPEN] },
    },
    { id: "TRIAL-EXPLORE-E-LATCH", kind: "operate", targetId: "TRIAL-EXPLORE-LATCH", onComplete: { setFlags: [UNBARRED] } },
  ],
  rewards: [
    // About one ordinary fight.
    { id: "TRIAL-EXPLORE-E-THANKS", exp: 10, items: { "item.coin": 5 } },
    { id: "TRIAL-EXPLORE-E-WALL", items: { "item.herb-pouch": 1 } },
  ],
  dialogues: [
    talk("TRIAL-EXPLORE-D-ASKS", "看菜地的人", "菜地没有水了。东边旧渠上有个小闸门，打开它，水就能流过来。", "我走不开。你能帮我去开一下吗？"),
    talk("TRIAL-EXPLORE-D-WAITS", "看菜地的人", "小闸门在东边，旧渠的旁边。不急，你慢慢来。"),
    talk("TRIAL-EXPLORE-D-THANKS", "看菜地的人", "水来了！你看，菜地湿了。", "谢谢你。这点钱你拿着，路上用。"),
    talk("TRIAL-EXPLORE-D-LATER", "看菜地的人", "菜苗已经冒出来了。路过的时候，再来看看吧。"),
    seen("TRIAL-EXPLORE-D-BAR", "推不动。门闩在另一边。"),
    seen("TRIAL-EXPLORE-D-CRACK", "别的石头都是干的，只有这里渗水，还长了草。", "石缝里有风。推一下，石板往里开了。"),
    seen("TRIAL-EXPLORE-D-WALL", "墙上刻着字：“水少的年份，先给菜地，再给水池。”", "墙边留着一个草药包，还能用。"),
  ],
  checkpoints: [
    { id: "TRIAL-EXPLORE-CP1", name: "菜地", chapterId: "CH01", areaId: FIELD, position: { x: 90, y: 270 }, facing: "east", planId: "TRIAL-EXPLORE-PLAN-1", planStepIndex: 0, saveable: true },
    { id: "TRIAL-EXPLORE-CP2", name: "菜地的路", chapterId: "CH01", areaId: FIELD, position: { x: 306, y: 270 }, facing: "east", planId: "TRIAL-EXPLORE-PLAN-1", planStepIndex: 2, trigger: { x: 300, y: 200, w: 12, h: 120 }, saveable: true },
    { id: "TRIAL-EXPLORE-CP3", name: "旧渠", chapterId: "CH01", areaId: CANAL, position: { x: 90, y: 270 }, facing: "east", planId: "TRIAL-EXPLORE-PLAN-2", planStepIndex: 0, trigger: { x: 84, y: 180, w: 12, h: 160 }, saveable: true },
    { id: "TRIAL-EXPLORE-CP4", name: "菜地的木门", chapterId: "CH01", areaId: FIELD, position: { x: 70, y: 106 }, facing: "south", planId: "TRIAL-EXPLORE-PLAN-3", planStepIndex: 0, trigger: { x: 50, y: 100, w: 40, h: 12 }, requiresFlags: [UNBARRED], saveable: true },
    { id: "TRIAL-EXPLORE-CP5", name: "旧渠的木门", chapterId: "CH01", areaId: CANAL, position: { x: 880, y: 118 }, facing: "south", planId: "TRIAL-EXPLORE-PLAN-4", planStepIndex: 0, trigger: { x: 850, y: 112, w: 100, h: 12 }, requiresFlags: [UNBARRED], saveable: true },
  ],
  autopilotRoutes: [
    route("R1A", FIELD, `${FIELD}-ASKS`, "看菜地的人", [[100, 270], [230, 310]]),
    route("R1B", FIELD, `${FIELD}-EAST`, "旧渠", [[230, 270], [540, 270], [540, 160], [606, 160], [660, 270], [942, 270]]),
    route("R2A", CANAL, `${CANAL}-CRACK`, "渗水的石缝", [[60, 270], [110, 270], [220, 150], [290, 150], [510, 158]]),
    route("R2B", CANAL, `${CANAL}-WALL`, "刻字的石墙", [[510, 158], [510, 60]]),
    route("R2C", CANAL, `${CANAL}-SLUICE`, "小闸门", [[510, 158], [510, 270], [712, 396]]),
    route("R2D", CANAL, `${CANAL}-LATCH`, "门闩", [[712, 270], [880, 270], [895, 82]]),
    route("R2E", CANAL, `${CANAL}-DOOR`, "木门", [[880, 66], [880, 14]]),
    route("R3A", FIELD, `${FIELD}-THANKS`, "看菜地的人", [[70, 80], [70, 270], [230, 310]]),
    route("R3B", FIELD, `${FIELD}-DOOR`, "木门", [[70, 270], [70, 14]]),
    route("R4A", CANAL, `${CANAL}-EAST`, "离开", [[880, 80], [880, 270], [942, 270]]),
  ],
  // The demo does everything once: there by the road, back and forth by the shortcut.
  autopilotPlans: [
    { id: "TRIAL-EXPLORE-PLAN-1", areaId: FIELD, next: "TRIAL-EXPLORE-PLAN-2", steps: [walk("R1A"), act("NPC-ASKS", "E-ASKS"), walk("R1B", { untilExit: `${FIELD}-EAST` })] },
    {
      id: "TRIAL-EXPLORE-PLAN-2",
      areaId: CANAL,
      next: "TRIAL-EXPLORE-PLAN-3",
      steps: [
        walk("R2A"),
        act("CRACK", "E-CRACK"),
        walk("R2B"),
        act("WALL", "E-WALL"),
        walk("R2C"),
        act("SLUICE", "E-SLUICE", { optional: true }),
        walk("R2D"),
        act("LATCH", "E-LATCH"),
        walk("R2E", { untilExit: `${CANAL}-DOOR` }),
      ],
    },
    {
      id: "TRIAL-EXPLORE-PLAN-3",
      areaId: FIELD,
      next: "TRIAL-EXPLORE-PLAN-4",
      startsWithFlags: [UNBARRED, OPEN],
      steps: [walk("R3A"), act("NPC-THANKS", "E-THANKS", { optional: true }), walk("R3B", { untilExit: `${FIELD}-DOOR` })],
    },
    { id: "TRIAL-EXPLORE-PLAN-4", areaId: CANAL, startsWithFlags: [UNBARRED], steps: [walk("R4A", { untilStage: "explore_done" })] },
  ],
  worldMaps: [
    {
      id: "CH01",
      width: 400,
      height: 130,
      nodes: [
        { id: "field", name: "菜地", areaIds: [FIELD], x: 20, y: 24, w: 144, h: 81, marks: [{ x: 70, y: 20, flag: UNBARRED, after: "捷径" }] },
        { id: "canal", name: "旧渠", areaIds: [CANAL], x: 236, y: 24, w: 144, h: 81, marks: [{ x: 510, y: 60, flag: FOUND, after: "石室" }, { x: 880, y: 20, flag: UNBARRED, after: "捷径" }] },
      ],
      ways: [{ from: "field", to: "canal" }],
    },
  ],
};
