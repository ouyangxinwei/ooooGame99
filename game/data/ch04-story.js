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
  stages: [
    { id: "ch04_outskirts", areaId: "CH04-A01" },
    { id: "ch04_camp", areaId: "CH04-A02", alsoAreaIds: ["CH04-A01"] },
  ],
  flags: [
    // Set by nothing: what asks for it says that the story goes on in a later version.
    flag("ch04_next_part", "后面的内容还没有做好"),
    flag("ch04_outskirts_fight_done", "外围的战斗结束"),
    flag("ch04_wall_seen", "看过石壁"),
    flag("ch04_waiting_talked", "和等水的人谈过"),
  ],
  quests: [{ id: "CH04-Q001", name: "走到核心", initialStatus: "inactive" }],
  objectives: [
    { id: "CH04-OBJ-OUTSKIRTS", label: "找到通往核心的路" },
    { id: "CH04-OBJ-WALL", label: "和维恩看看石壁" },
    { id: "CH04-OBJ-CAMP", label: "去修复团体的营地看看" },
    { id: "CH04-OBJ-UPKEEP", label: "去外围维护区，让水稳下来" },
  ],
  interactables: [
    thing("A01", "WALL", "observable", "刻满记号的石壁", "E003"),
    thing("A02", "WAITING", "npc", "等水的人", "E004", { repeats: true }),
    thing("A02", "REPAIRER", "npc", "修复团体的人", "E028", { repeats: true }),
    thing("A02", "MERCHANT", "npc", "换货的人", "E027", { shopId: "shop.quarter" }),
    thing("A02", "LETTER", "observable", "伊芙的信", "E026"),
    thing("A02", "EXIT-EAST", "mechanism", "外围维护区", "E-NEXT"),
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
      id: "CH04-E004",
      name: "和等水的人交谈",
      kind: "npc_dialogue",
      targetId: "CH04-A02-WAITING",
      dialogueId: "CH04-DLG-002",
      onComplete: { setFlags: ["ch04_waiting_talked"], objectiveId: "CH04-OBJ-UPKEEP" },
    },
    { id: "CH04-E026", name: "读伊芙的第三封信", kind: "observe", targetId: "CH04-A02-LETTER", dialogueId: "CH04-DLG-017" },
    { id: "CH04-E027", name: "和换货的人说话", kind: "npc_dialogue", targetId: "CH04-A02-MERCHANT", dialogueId: "CH04-DLG-018" },
    { id: "CH04-E028", name: "和修复团体的人说话", kind: "npc_dialogue", targetId: "CH04-A02-REPAIRER", dialogueId: "CH04-DLG-019" },
    {
      id: "CH04-E-NEXT",
      name: "后面的内容还没有做好",
      kind: "operate",
      targetId: "CH04-A02-EXIT-EAST",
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
    talk("DLG-002",
      ["等水的人", "我们从石湾来。井干了以后，又等了两年。"],
      ["等水的人", "瑟恩说，核心一转，水就会回去。他没有骗过我们。"],
      ["岚", "如果水是从别的地方来的呢？"],
      ["等水的人", "……那个地方的人，也会来这里等吗？"]),
    talk("DLG-017",
      ["换货的人", "最后一封了吧？再往里走，我可就不去了。"],
      ["信", "水还是老样子，不多，也没有断。孩子们学会看水位的记号了。你那边的事，我帮不上忙，你自己拿主意。回来的时候，记得走东边的路，南边的桥还没修。——伊芙"]),
    talk("DLG-018", ["换货的人", "这里的人没什么可换的，我还是来了。捡到的东西，我照样收。"]),
    talk("DLG-019", ["修复团体的人", "水桶一天只能装满一半。瑟恩把自己那份让出去了，还以为我们没看见。"]),
  ],
};
