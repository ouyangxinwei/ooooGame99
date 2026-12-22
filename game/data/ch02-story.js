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
export const CH02_STORY = {
  stages: [{ id: "ch02_road", areaId: "CH02-A01" }],
  flags: [
    // Set by nothing: what asks for it says that the story goes on in a later version.
    { id: "ch02_next_part", label: "后面的内容还没有做好" },
  ],
  quests: [{ id: "CH02-Q001", name: "前往古代城市", initialStatus: "inactive" }],
  objectives: [{ id: "CH02-OBJ-ROAD", label: "沿旧商路前往城市" }],
  interactables: [
    { id: "CH02-MECH-ROAD-END", kind: "mechanism", name: "前面的路", areaId: "CH02-A01", markerId: "CH02-A01-EXIT-EAST", interactRadius: 40, eventId: "CH02-E-NEXT" },
  ],
  events: [
    { id: "CH02-E001", name: "进入第二章", kind: "area_enter", areaId: "CH02-A01" },
    {
      id: "CH02-E-NEXT",
      name: "后面的内容还没有做好",
      kind: "operate",
      targetId: "CH02-MECH-ROAD-END",
      requires: { flags: ["ch02_next_part"] },
      refusalHints: [{ flag: "ch02_next_part", text: "第二章做到这里。前面的路会在以后的版本里打开。" }],
    },
  ],
  dialogues: [],
};
