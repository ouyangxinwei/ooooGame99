/**
 * @module data/ch04-story
 * Responsibility: chapter 4 story content used by rules, in the same form as data/ch01-story: interactable objects,
 *   flags, quests, objectives, events, dialogues and the run stages that follow chapter 3's.
 * Owns state: none (static content; frozen by app/ at startup).
 * Public API: CH04_STORY
 * Depends on: none
 *
 * Ids follow design/03-level-design/chapter-04/chapter-04-event-registry-v1.0.md, the words
 * chapter-04-texts-v1.0.md. The player may walk back to every area of the chapter, so each stage names the ones before
 * it (alsoAreaIds), and every way on asks for the events that set an objective before it.
 */
const thing = (area, name, kind, label, eventId, more = {}) => ({ id: `CH04-${area}-${name}`, kind, name: label, areaId: `CH04-${area}`, markerId: `CH04-${area}-${name}`, interactRadius: 40, eventId: `CH04-${eventId}`, ...more });
/** lines: ["speaker", "text"]. Lines without a person speaking are seen, not said. */
const talk = (id, ...lines) => ({ id: `CH04-${id}`, style: lines.every(([speaker]) => speaker === "观察") ? "observation" : "dialogue", lines: lines.map(([speaker, text]) => ({ speaker, text })) });
const flag = (id, label) => ({ id, label });

export const CH04_STORY = {
  stages: [{ id: "ch04_outskirts", areaId: "CH04-A01" }],
  flags: [
    // Set by nothing: what asks for it says that the story goes on in a later version.
    flag("ch04_next_part", "后面的内容还没有做好"),
    flag("ch04_outskirts_fight_done", "外围的战斗结束"),
    flag("ch04_wall_seen", "看过石壁"),
  ],
  quests: [{ id: "CH04-Q001", name: "走到核心", initialStatus: "inactive" }],
  objectives: [
    { id: "CH04-OBJ-OUTSKIRTS", label: "找到通往核心的路" },
    { id: "CH04-OBJ-WALL", label: "和维恩看看石壁" },
    { id: "CH04-OBJ-CAMP", label: "去修复团体的营地看看" },
  ],
  interactables: [
    thing("A01", "WALL", "observable", "刻满记号的石壁", "E003"),
    thing("A01", "EXIT-EAST", "mechanism", "修复团体营地", "E-NEXT"),
  ],
  events: [
    { id: "CH04-E001", name: "进入第四章", kind: "area_enter", areaId: "CH04-A01" },
    { id: "CH04-E002", name: "中央核心外围的战斗", kind: "encounter", areaId: "CH04-A01", encounterId: "CH04-ENC-OUTSKIRTS", onComplete: { setFlags: ["ch04_outskirts_fight_done"], objectiveId: "CH04-OBJ-WALL" } },
    {
      id: "CH04-E003",
      name: "和维恩看石壁",
      kind: "observe",
      targetId: "CH04-A01-WALL",
      dialogueId: "CH04-DLG-001",
      requires: { flags: ["ch04_outskirts_fight_done"] },
      refusalHints: [{ flag: "ch04_outskirts_fight_done", text: "敌人还在附近，先别分心。" }],
      onComplete: { setFlags: ["ch04_wall_seen"], objectiveId: "CH04-OBJ-CAMP" },
    },
    {
      id: "CH04-E-NEXT",
      name: "后面的内容还没有做好",
      kind: "operate",
      targetId: "CH04-A01-EXIT-EAST",
      requires: { flags: ["ch04_next_part"] },
      refusalHints: [{ flag: "ch04_next_part", text: "第四章做到这里。前面的路会在以后的版本里打开。" }],
    },
  ],
  dialogues: [
    talk("DLG-001",
      ["观察", "石壁上刻着几百个记号，每个记号下面有一道细槽。有的还湿着，更多的已经干了。"],
      ["维恩", "这里记着每一个接进来的地方。我找到了城市，也找到了你们的村子。"],
      ["岚", "干掉的这些，后来怎么样了？"],
      ["维恩", "石壁上没有写。"]),
  ],
};
