/**
 * @module data/ch02-story
 * Responsibility: chapter 2 story content used by rules, in the same form as data/ch01-story: interactable objects,
 *   flags, quests, objectives, events, dialogues and the run stages that follow chapter 1's.
 * Owns state: none (static content; frozen by app/ at startup).
 * Public API: CH02_STORY
 * Depends on: none
 *
 * Ids follow design/03-level-design/chapter-02/chapter-02-event-registry-v1.0.md, the words
 * chapter-02-texts-v1.0.md. The player may walk back to every area of the chapter, so each stage names the ones before
 * it (alsoAreaIds), and every way on asks for the events that set an objective before it.
 */
const thing = (area, name, kind, label, eventId, more = {}) => ({ id: `CH02-${area}-${name}`, kind, name: label, areaId: `CH02-${area}`, markerId: `CH02-${area}-${name}`, interactRadius: 40, eventId: `CH02-${eventId}`, ...more });
/** lines: ["speaker", "text"]. Lines without a person speaking are seen, not said. */
const talk = (id, ...lines) => ({ id: `CH02-${id}`, style: lines.every(([speaker]) => speaker === "观察") ? "observation" : "dialogue", lines: lines.map(([speaker, text]) => ({ speaker, text })) });
const flag = (id, label) => ({ id, label });

export const CH02_STORY = {
  stages: [
    { id: "ch02_road", areaId: "CH02-A01" },
    { id: "ch02_canyon", areaId: "CH02-A02", alsoAreaIds: ["CH02-A01"] },
    { id: "ch02_outskirts", areaId: "CH02-A03", alsoAreaIds: ["CH02-A01", "CH02-A02"] },
    { id: "ch02_quarter", areaId: "CH02-A04", alsoAreaIds: ["CH02-A01", "CH02-A02", "CH02-A03"] },
  ],
  flags: [
    // Set by nothing: what asks for it says that the story goes on in a later version.
    flag("ch02_next_part", "后面的内容还没有做好"),
    flag("ch02_road_fight_done", "旧商路的战斗结束"),
    flag("ch02_met_vayne", "遇见维恩"),
    flag("ch02_core_touched", "碰过峡谷的源流核心"),
    flag("ch02_facility_open", "观察设施打开"),
    flag("ch02_vayne_joined", "和维恩同行"),
    flag("ch02_city_gate_open", "城门打开"),
    flag("ch02_well_talked", "和看井的人谈过"),
    flag("ch02_canyon_a_wet", "断渠：石槽一有水"),
    flag("ch02_canyon_a_down", "断渠：水从石槽一往南"),
    flag("ch02_canyon_a_up", "断渠：水从石槽一往北漏掉"),
    flag("ch02_canyon_c_wet", "断渠：石槽三有水"),
    flag("ch02_canyon_c_on", "断渠：水从石槽三往东"),
    flag("ch02_canyon_c_back", "断渠：水从石槽三往西漏掉"),
    flag("ch02_canyon_solved", "断渠：接通"),
  ],
  quests: [
    { id: "CH02-Q001", name: "前往古代城市", initialStatus: "inactive" },
    { id: "CH02-Q002", name: "了解缺水的聚落", initialStatus: "inactive" },
  ],
  objectives: [
    { id: "CH02-OBJ-ROAD", label: "沿旧商路前往城市" },
    { id: "CH02-OBJ-FACILITY", label: "打开观察设施" },
    { id: "CH02-OBJ-CITY", label: "进入古代城市" },
    { id: "CH02-OBJ-WELL", label: "和看井的人谈谈" },
    { id: "CH02-OBJ-STATION", label: "前往北边的分站" },
  ],
  interactables: [
    thing("A02", "VAYNE", "npc", "维恩", "E003", { repeats: true }),
    thing("A02", "CORE", "observable", "源流核心", "E004"),
    thing("A02", "VAYNE-INSIDE", "npc", "维恩", "E006", { repeats: true }),
    thing("A03", "VAYNE", "npc", "维恩", "E030", { repeats: true }),
    thing("A04", "KEEPER", "npc", "看井的人", "E008", { repeats: true }),
    // The merchant: the first talk is short, after it the same key opens the shop.
    thing("A04", "MERCHANT", "npc", "换货的人", "E028", { shopId: "shop.quarter" }),
    thing("A04", "RESIDENT", "npc", "居民", "E029", { repeats: true }),
    thing("A04", "VAYNE", "npc", "维恩", "E031", { repeats: true }),
    thing("A04", "NEXT", "mechanism", "前面的路", "E-NEXT", { markerId: "CH02-A04-EXIT-NORTH" }),
  ],
  events: [
    { id: "CH02-E001", name: "进入第二章", kind: "area_enter", areaId: "CH02-A01" },
    { id: "CH02-E002", name: "旧商路的战斗", kind: "encounter", areaId: "CH02-A01", encounterId: "CH02-ENC-ROAD", onComplete: { setFlags: ["ch02_road_fight_done"] } },
    {
      id: "CH02-E003",
      name: "遇见维恩",
      kind: "npc_dialogue",
      targetId: "CH02-A02-VAYNE",
      dialogueId: "CH02-DLG-001",
      onComplete: { setFlags: ["ch02_met_vayne"], objectiveId: "CH02-OBJ-FACILITY" },
    },
    {
      id: "CH02-E004",
      name: "触碰峡谷的源流核心",
      kind: "observe",
      targetId: "CH02-A02-CORE",
      dialogueId: "CH02-PERC-001",
      dialogueVariants: [{ flag: "ch02_facility_open", dialogueId: "CH02-PERC-002" }],
      revealsWaterways: true,
      requires: { flags: ["ch02_met_vayne"] },
      refusalHints: [{ flag: "ch02_met_vayne", text: "先问问设施门口的人。" }],
      // Who did not learn to perceive in chapter 1 learns it here.
      onComplete: { setFlags: ["ch02_core_touched", "ch01_perception_tutorial_done"] },
    },
    {
      id: "CH02-E005",
      name: "解开断渠拼接",
      kind: "puzzle",
      areaId: "CH02-A02",
      puzzleId: "puzzle.ch02-canyon",
      requires: { flags: ["ch02_core_touched"] },
      refusalHints: [{ flag: "ch02_met_vayne", text: "先问问设施门口的人。" }, { flag: "ch02_core_touched", text: "先看看水从哪里来。" }],
      onComplete: { setFlags: ["ch02_facility_open"] },
    },
    {
      id: "CH02-E006",
      name: "和维恩看记录",
      kind: "npc_dialogue",
      targetId: "CH02-A02-VAYNE-INSIDE",
      dialogueId: "CH02-DLG-002",
      requires: { flags: ["ch02_facility_open"] },
      onComplete: { setFlags: ["ch02_vayne_joined"], objectiveId: "CH02-OBJ-CITY" },
    },
    { id: "CH02-E007", name: "城门前的战斗", kind: "encounter", areaId: "CH02-A03", encounterId: "CH02-ENC-GATE", onComplete: { setFlags: ["ch02_city_gate_open"], completeQuests: ["CH02-Q001"] } },
    {
      id: "CH02-E008",
      name: "和看井的人交谈",
      kind: "npc_dialogue",
      targetId: "CH02-A04-KEEPER",
      dialogueId: "CH02-DLG-003",
      onComplete: { setFlags: ["ch02_well_talked"], objectiveId: "CH02-OBJ-STATION" },
    },
    { id: "CH02-E028", name: "和换货的人说话", kind: "npc_dialogue", targetId: "CH02-A04-MERCHANT", dialogueId: "CH02-DLG-016" },
    { id: "CH02-E029", name: "和居民说话", kind: "npc_dialogue", targetId: "CH02-A04-RESIDENT", dialogueId: "CH02-DLG-017" },
    { id: "CH02-E030", name: "和维恩说话：城门内", kind: "npc_dialogue", targetId: "CH02-A03-VAYNE", dialogueId: "CH02-DLG-021", requires: { flags: ["ch02_city_gate_open"] } },
    { id: "CH02-E031", name: "和维恩说话：生活区", kind: "npc_dialogue", targetId: "CH02-A04-VAYNE", dialogueId: "CH02-DLG-022" },
    {
      id: "CH02-E-NEXT",
      name: "后面的内容还没有做好",
      kind: "operate",
      targetId: "CH02-A04-NEXT",
      requires: { flags: ["ch02_well_talked", "ch02_next_part"] },
      refusalHints: [
        { flag: "ch02_well_talked", text: "先和看井的人谈谈。" },
        { flag: "ch02_next_part", text: "第二章做到这里。前面的路会在以后的版本里打开。" },
      ],
    },
  ],
  dialogues: [
    talk("DLG-001",
      ["维恩", "你也是来找水的？我查了三天，这处设施就是打不开。"],
      ["岚", "我从下游来。村里的水越来越少，路标指向这边。"],
      ["维恩", "石槽上刻三道线的，是主水路。我看得懂标记，却看不出水断在哪里。"]),
    talk("PERC-001", ["观察", "水从石壁里渗出来，沿着石槽走了一段，停在一处转错方向的开口前。"]),
    talk("PERC-002", ["观察", "水沿着石槽一直流进设施，路上没有再停下。"]),
    talk("DLG-002",
      ["维恩", "记录上说，古代城市给周围的聚落送过水，年年不断。"],
      ["维恩", "你怎么知道水停在那里？"],
      ["岚", "碰到那块石头的时候，能看出水往哪边走。"],
      ["维恩", "记录里没有写过这种事。我想亲眼看看城里是什么样子。一起走吧。"]),
    talk("DLG-003",
      ["看井的人", "井里的水，一天只够打两回了。"],
      ["看井的人", "瑟恩的人在北边修那座旧分站。上一个聚落，就是他帮着恢复的。"],
      ["维恩", "城里的记录说，水是一夜之间停的。"],
      ["看井的人", "我祖母不是这么说的。她说，水是一年比一年少。"]),
    talk("DLG-016", ["换货的人", "路上捡到的东西，我都收。草药包也有卖的。要看看吗？"]),
    talk("DLG-017", ["居民", "今天轮到我家打水，只能打半桶。"]),
    talk("DLG-021", ["维恩", "城门上也刻着三道线。主水路是从这里进城的。"]),
    talk("DLG-022", ["维恩", "这条小水渠上没有刻线，是后来的人自己挖的。"]),
  ],
};
