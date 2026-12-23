/**
 * @module data/ch03-story
 * Responsibility: chapter 3 story content used by rules, in the same form as data/ch01-story: interactable objects,
 *   flags, quests, objectives, events, dialogues and the run stages that follow chapter 2's.
 * Owns state: none (static content; frozen by app/ at startup).
 * Public API: CH03_STORY
 * Depends on: none
 *
 * Ids follow design/03-level-design/chapter-03/chapter-03-event-registry-v1.0.md, the words
 * chapter-03-texts-v1.0.md. The player may walk back to every area of the chapter, so each stage names the ones before
 * it (alsoAreaIds), and every way on asks for the events that set an objective before it.
 */
const thing = (area, name, kind, label, eventId, more = {}) => ({ id: `CH03-${area}-${name}`, kind, name: label, areaId: `CH03-${area}`, markerId: `CH03-${area}-${name}`, interactRadius: 40, eventId: `CH03-${eventId}`, ...more });
/** lines: ["speaker", "text"]. Lines without a person speaking are seen, not said. */
const talk = (id, ...lines) => ({ id: `CH03-${id}`, style: lines.every(([speaker]) => speaker === "观察") ? "observation" : "dialogue", lines: lines.map(([speaker, text]) => ({ speaker, text })) });
const flag = (id, label) => ({ id, label });

export const CH03_STORY = {
  stages: [
    { id: "ch03_gallery", areaId: "CH03-A01" },
    { id: "ch03_station", areaId: "CH03-A02", alsoAreaIds: ["CH03-A01"] },
  ],
  flags: [
    // Set by nothing: what asks for it says that the story goes on in a later version.
    flag("ch03_next_part", "后面的内容还没有做好"),
    flag("ch03_sealed_branch_seen", "看过被封的支路"),
    flag("ch03_gallery_fight_done", "主廊的战斗结束"),
    flag("ch03_wheel_turning", "水轮转动"),
    flag("ch03_map_seen", "看过分区图"),
    flag("ch03_station_fed", "断渠：石槽一有水"),
    flag("ch03_station_up", "断渠：水从石槽一往北"),
    flag("ch03_station_down", "断渠：水从石槽一往南"),
    flag("ch03_station_spill", "断渠：水从石槽一往东漏掉"),
    flag("ch03_station_turn_wet", "断渠：石槽二有水"),
    flag("ch03_station_turn_on", "断渠：水从石槽二往东"),
    flag("ch03_station_turn_back", "断渠：水从石槽二往西漏掉"),
    flag("ch03_station_upper", "断渠：水从上面到水轮"),
    flag("ch03_station_lower", "断渠：水从下面到水轮"),
    flag("ch03_station_solved", "断渠：两头都有水"),
  ],
  quests: [{ id: "CH03-Q001", name: "查明水往哪里去", initialStatus: "inactive" }],
  objectives: [
    { id: "CH03-OBJ-GALLERY", label: "沿输水主廊往里走" },
    { id: "CH03-OBJ-STATION", label: "让维护站的水轮转起来" },
    { id: "CH03-OBJ-MAP", label: "和维恩看分区图" },
    { id: "CH03-OBJ-EDGE", label: "去看水位管编号所在的地方" },
  ],
  interactables: [
    thing("A01", "BRANCH", "observable", "封死的支路", "E002"),
    thing("A02", "MAP", "observable", "分区图", "E005"),
    thing("A02", "LOG", "observable", "封存的调节日志", "E032"),
    thing("A02", "EXIT-EAST", "mechanism", "失衡边缘", "E-NEXT"),
  ],
  events: [
    { id: "CH03-E001", name: "进入第三章", kind: "area_enter", areaId: "CH03-A01" },
    { id: "CH03-E002", name: "和维恩看被封的支路", kind: "observe", targetId: "CH03-A01-BRANCH", dialogueId: "CH03-DLG-001", onComplete: { setFlags: ["ch03_sealed_branch_seen"] } },
    { id: "CH03-E003", name: "输水主廊的战斗", kind: "encounter", areaId: "CH03-A01", encounterId: "CH03-ENC-GALLERY", onComplete: { setFlags: ["ch03_gallery_fight_done"] } },
    { id: "CH03-E004", name: "解开断渠拼接", kind: "puzzle", areaId: "CH03-A02", puzzleId: "puzzle.ch03-station", onComplete: { setFlags: ["ch03_wheel_turning"], objectiveId: "CH03-OBJ-MAP" } },
    {
      id: "CH03-E005",
      name: "和维恩看分区图",
      kind: "observe",
      targetId: "CH03-A02-MAP",
      dialogueId: "CH03-DLG-002",
      requires: { flags: ["ch03_wheel_turning"] },
      onComplete: { setFlags: ["ch03_map_seen"], objectiveId: "CH03-OBJ-EDGE" },
    },
    { id: "CH03-E032", name: "看封存的调节日志", kind: "observe", targetId: "CH03-A02-LOG", dialogueId: "CH03-CLUE-013", requires: { flags: ["ch03_wheel_turning"] } },
    {
      id: "CH03-E-NEXT",
      name: "后面的内容还没有做好",
      kind: "operate",
      targetId: "CH03-A02-EXIT-EAST",
      requires: { flags: ["ch03_map_seen", "ch03_next_part"] },
      refusalHints: [{ flag: "ch03_map_seen", text: "先和维恩看看分区图。" }, { flag: "ch03_next_part", text: "第三章做到这里。前面的路会在以后的版本里打开。" }],
    },
  ],
  dialogues: [
    talk("DLG-001",
      ["维恩", "石块是从里面砌上的。砌的人没打算再出来，也不想让水过去。"],
      ["岚", "不是坏了，是有人把它关上的。"],
      ["维恩", "城里的记录说，这里的设施是一夜之间坏掉的。"]),
    talk("DLG-002",
      ["观察", "图上画着几十个小圆，各有自己的水路。后来刻上的粗线，把它们都连到了中间。"],
      ["维恩", "小圆比粗线早得多。这些节点，原来是各管各的。"],
      ["岚", "这个编号，和分站最远的那根水位管一样。"],
      ["维恩", "指令写得很清楚。每隔几年，送水的数字就往上加一次。没有写谁少了。"]),
    talk("CLUE-013",
      ["观察", "最早的一页写着：按各地回报的水位调整。往后翻，这句话不见了，只剩下要送出去的数字。"],
      ["观察", "日志下面压着一个草药包，纸还是干的。"]),
  ],
};
