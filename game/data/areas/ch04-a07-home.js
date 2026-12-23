/**
 * @module data/areas/ch04-a07-home
 * Responsibility: what the village of chapter 1 holds in the spring after chapter 4 (CH04-A07).
 * Owns state: none (static content).
 * Public API: AREA_CH04_A07
 * Depends on: none
 *
 * Design: design/03-level-design/chapter-04/chapter-04-master-v1.0.md section 7. The app puts it over the return
 * village of chapter 1 (app/game-data), whose picture, obstacles and water it keeps. No checkpoint and no way out: a save
 * from before the choice leads back to it.
 */
const LINK = "ch04_ending_link";
const APART = "ch04_ending_apart";

export const AREA_CH04_A07 = {
  id: "CH04-A07",
  order: "A07",
  name: "边境村庄",
  // The village's own obstacles come from the app; these are added to them. The basin is only there when it was dug.
  moreObstacles: [{ id: "reservoir", kind: "canal", x: 486, y: 474, w: 110, h: 30, openWhenFlag: LINK }],
  backdropDecor: [{ kind: "reservoir", inGreybox: true, x: 486, y: 474, w: 110, h: 30, showWhenFlag: APART }],
  markers: [
    { id: "CH04-A07-EVE", kind: "npc", sprite: "npc.eve", x: 540, y: 338, label: "伊芙" },
    { id: "CH04-A07-VILLAGER", kind: "npc", x: 400, y: 336, label: "村民", clothes: "plain" },
    { id: "CH04-A07-STONEBAY", kind: "npc", x: 742, y: 262, label: "石湾来的人", clothes: "worn", showWhenFlag: "ch04_commission_thanked" },
    { id: "CH04-A07-LETTER", kind: "clue", trace: "letter", x: 470, y: 330, label: "维恩的信" },
    // Connected: a gauge that names the places downstream, and people from elsewhere who learn at the canal.
    { id: "CH04-A07-GAUGE", kind: "clue", trace: "gaugepole", labelBelow: true, x: 620, y: 380, label: "水位管", showWhenFlag: LINK },
    { id: "CH04-A07-LEARNER-A", kind: "npc", x: 584, y: 368, label: "", clothes: "trader", showWhenFlag: LINK },
    { id: "CH04-A07-LEARNER-B", kind: "npc", x: 656, y: 346, label: "", clothes: "repairer", showWhenFlag: LINK },
    // Apart: a basin of their own, and more people who watch the water.
    { id: "CH04-A07-RESERVOIR", kind: "clue", labelBelow: true, x: 500, y: 484, label: "蓄水池", showWhenFlag: APART },
    { id: "CH04-A07-WATCHER-A", kind: "npc", x: 616, y: 484, label: "", clothes: "keeper", showWhenFlag: APART },
    { id: "CH04-A07-WATCHER-B", kind: "npc", x: 250, y: 370, label: "", clothes: "repairer", showWhenFlag: APART },
  ],
  exits: [
    {
      // The end of the whole story: it is said in the text box, and the player may go on walking about.
      id: "CH04-A07-END",
      afterEvent: "CH04-E017",
      onReach: { stage: "ch04_complete", objectiveId: "CH04-OBJ-END-LINK", objectiveVariants: [{ flag: APART, objectiveId: "CH04-OBJ-END-APART" }] },
    },
  ],
};
