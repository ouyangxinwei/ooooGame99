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
  ],
  flags: [
    // Set by nothing: what asks for it says that the story goes on in a later version.
    flag("ch02_next_part", "后面的内容还没有做好"),
    flag("ch02_road_fight_done", "旧商路的战斗结束"),
    flag("ch02_met_vayne", "遇见维恩"),
    flag("ch02_core_touched", "碰过峡谷的源流核心"),
    flag("ch02_facility_open", "观察设施打开"),
    flag("ch02_vayne_joined", "和维恩同行"),
    flag("ch02_canyon_a_wet", "断渠：石槽一有水"),
    flag("ch02_canyon_a_down", "断渠：水从石槽一往南"),
    flag("ch02_canyon_a_up", "断渠：水从石槽一往北漏掉"),
    flag("ch02_canyon_c_wet", "断渠：石槽三有水"),
    flag("ch02_canyon_c_on", "断渠：水从石槽三往东"),
    flag("ch02_canyon_c_back", "断渠：水从石槽三往西漏掉"),
    flag("ch02_canyon_solved", "断渠：接通"),
  ],
  quests: [{ id: "CH02-Q001", name: "前往古代城市", initialStatus: "inactive" }],
  objectives: [
    { id: "CH02-OBJ-ROAD", label: "沿旧商路前往城市" },
    { id: "CH02-OBJ-FACILITY", label: "打开观察设施" },
    { id: "CH02-OBJ-CITY", label: "进入古代城市" },
  ],
  interactables: [
    thing("A02", "VAYNE", "npc", "维恩", "E003", { repeats: true }),
    thing("A02", "CORE", "observable", "源流核心", "E004"),
    thing("A02", "VAYNE-INSIDE", "npc", "维恩", "E006", { repeats: true }),
    thing("A02", "NEXT", "mechanism", "前面的路", "E-NEXT", { markerId: "CH02-A02-EXIT-EAST" }),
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
    {
      id: "CH02-E-NEXT",
      name: "后面的内容还没有做好",
      kind: "operate",
      targetId: "CH02-A02-NEXT",
      requires: { flags: ["ch02_facility_open", "ch02_vayne_joined", "ch02_next_part"] },
      refusalHints: [
        { flag: "ch02_facility_open", text: "设施还关着。先弄清水断在哪里。" },
        { flag: "ch02_vayne_joined", text: "先进设施，和维恩看看记录。" },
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
  ],
};
