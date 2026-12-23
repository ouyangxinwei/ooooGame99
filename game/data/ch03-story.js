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
  stages: [{ id: "ch03_gallery", areaId: "CH03-A01" }],
  flags: [
    // Set by nothing: what asks for it says that the story goes on in a later version.
    flag("ch03_next_part", "后面的内容还没有做好"),
    flag("ch03_sealed_branch_seen", "看过被封的支路"),
    flag("ch03_gallery_fight_done", "主廊的战斗结束"),
  ],
  quests: [{ id: "CH03-Q001", name: "查明水往哪里去", initialStatus: "inactive" }],
  objectives: [{ id: "CH03-OBJ-GALLERY", label: "沿输水主廊往里走" }],
  interactables: [
    thing("A01", "BRANCH", "observable", "封死的支路", "E002"),
    thing("A01", "EXIT-EAST", "mechanism", "分流维护站", "E-NEXT"),
  ],
  events: [
    { id: "CH03-E001", name: "进入第三章", kind: "area_enter", areaId: "CH03-A01" },
    { id: "CH03-E002", name: "和维恩看被封的支路", kind: "observe", targetId: "CH03-A01-BRANCH", dialogueId: "CH03-DLG-001", onComplete: { setFlags: ["ch03_sealed_branch_seen"] } },
    { id: "CH03-E003", name: "输水主廊的战斗", kind: "encounter", areaId: "CH03-A01", encounterId: "CH03-ENC-GALLERY", onComplete: { setFlags: ["ch03_gallery_fight_done"] } },
    {
      id: "CH03-E-NEXT",
      name: "后面的内容还没有做好",
      kind: "operate",
      targetId: "CH03-A01-EXIT-EAST",
      requires: { flags: ["ch03_next_part"] },
      refusalHints: [{ flag: "ch03_next_part", text: "第三章做到这里。前面的路会在以后的版本里打开。" }],
    },
  ],
  dialogues: [
    talk("DLG-001",
      ["维恩", "石块是从里面砌上的。砌的人没打算再出来，也不想让水过去。"],
      ["岚", "不是坏了，是有人把它关上的。"],
      ["维恩", "城里的记录说，这里的设施是一夜之间坏掉的。"]),
  ],
};
