/**
 * @module data/trial-devices
 * Responsibility: the place where water let loose in a fight is tried (0182): ?trial=devices.
 * Owns state: none (static content).
 * Public API: TRIAL_DEVICES
 * Depends on: none
 *
 * One raider and one channel, then two raiders with a channel on either side. Used in the game from chapter 2 on
 * (combat design section 4.1). The basins in the north show where the water comes from.
 */
const AREA_ID = "TRIAL-DEVICES";

const channel = (x) => ({ x, y: 150, w: 44, h: 240 });
const basin = (x) => ({ x: x - 12, y: 96, w: 68, h: 54 });
const drawnChannel = (x) => [
  { kind: "ruin", look: "basin", ...basin(x), label: "" },
  { kind: "channel", ...channel(x), label: "" },
];
const valve = (name, x) => ({ id: `${AREA_ID}-${name}`, kind: "lever", x, y: 270, label: "阀门" });
const route = (id, targetLabel, waypoints) => ({ id: `${AREA_ID}-${id}`, areaId: AREA_ID, targetLabel, targetMarkerId: `${AREA_ID}-END`, waypoints: waypoints.map(([x, y]) => ({ x, y, tolerance: 4 })) });
const raider = (x, y) => ({ typeId: "CH01-ENEMY-MELEE", x, y, facing: "west" });

export const TRIAL_DEVICES = {
  config: { startCheckpointId: "TRIAL-DEVICES-CP01", startObjectiveId: "TRIAL-DEVICES-OBJ-FIGHT" },
  areas: [
    {
      id: AREA_ID,
      order: "试玩",
      name: "试玩：放水",
      width: 960,
      height: 540,
      ground: "ruins",
      decor: [
        { kind: "ruinfloor", x: 90, y: 130, w: 330, h: 280, label: "" },
        { kind: "ruinfloor", x: 520, y: 130, w: 390, h: 280, label: "" },
        ...drawnChannel(230),
        ...drawnChannel(600),
        ...drawnChannel(780),
        { kind: "label", x: 255, y: 420, w: 0, h: 0, label: "一个敌人" },
        { kind: "label", x: 715, y: 420, w: 0, h: 0, label: "两个敌人" },
      ],
      obstacles: [],
      reservedSpaces: [
        { id: "TRIAL-DEVICES-SPACE-01", x: 90, y: 130, w: 330, h: 280 },
        { id: "TRIAL-DEVICES-SPACE-02", x: 520, y: 130, w: 390, h: 280 },
      ],
      markers: [
        valve("VALVE-01", 208),
        valve("VALVE-02", 578),
        valve("VALVE-03", 756),
        { id: "TRIAL-DEVICES-END", kind: "clue", x: 940, y: 270, label: "" },
      ],
      exits: [],
    },
  ],
  checkpoints: [
    { id: "TRIAL-DEVICES-CP01", name: "试玩起点", chapterId: "CH01", areaId: AREA_ID, position: { x: 40, y: 290 }, facing: "east", planId: "TRIAL-DEVICES-PLAN", planStepIndex: 0, saveable: true },
    { id: "TRIAL-DEVICES-CP02", name: "两场之间", chapterId: "CH01", areaId: AREA_ID, position: { x: 470, y: 290 }, facing: "east", planId: "TRIAL-DEVICES-PLAN", planStepIndex: 2, trigger: { x: 464, y: 200, w: 12, h: 180 }, requiresFlags: ["trial_devices_one_done"], saveable: true },
  ],
  autopilotRoutes: [
    route("R01", "一个敌人", [[60, 290], [100, 290]]),
    route("R02", "两个敌人", [[430, 290], [500, 290], [540, 290]]),
    route("R03", "试玩场地的尽头", [[930, 290]]),
  ],
  autopilotPlans: [
    {
      id: "TRIAL-DEVICES-PLAN",
      areaId: AREA_ID,
      steps: [
        { kind: "walk", routeId: "TRIAL-DEVICES-R01" },
        { kind: "combat", encounterId: "TRIAL-DEVICES-ENC-01", eventId: "TRIAL-DEVICES-E01", deviceStand: { x: 204, y: 284 } },
        { kind: "walk", routeId: "TRIAL-DEVICES-R02" },
        { kind: "combat", encounterId: "TRIAL-DEVICES-ENC-02", eventId: "TRIAL-DEVICES-E02", deviceStand: { x: 574, y: 284 } },
        { kind: "walk", routeId: "TRIAL-DEVICES-R03" },
      ],
    },
  ],
  flags: [
    { id: "trial_devices_one_done", label: "一个敌人已打败" },
    { id: "trial_devices_two_done", label: "两个敌人已打败" },
  ],
  objectives: [
    { id: "TRIAL-DEVICES-OBJ-FIGHT", label: "试玩：把敌人引进水道，在阀门旁放水，再反击" },
    { id: "TRIAL-DEVICES-OBJ-DONE", label: "试玩完成。重新开始可以再打一次。" },
  ],
  stages: [{ id: "trial_devices", areaId: AREA_ID }],
  events: [
    { id: "TRIAL-DEVICES-E01", kind: "encounter", areaId: AREA_ID, encounterId: "TRIAL-DEVICES-ENC-01", onComplete: { setFlags: ["trial_devices_one_done"] } },
    { id: "TRIAL-DEVICES-E02", kind: "encounter", areaId: AREA_ID, encounterId: "TRIAL-DEVICES-ENC-02", onComplete: { setFlags: ["trial_devices_two_done"], objectiveId: "TRIAL-DEVICES-OBJ-DONE" } },
  ],
  encounters: [
    {
      id: "TRIAL-DEVICES-ENC-01",
      areaId: AREA_ID,
      eventId: "TRIAL-DEVICES-E01",
      trigger: { x: 100, y: 140, w: 310, h: 260 },
      enemies: [raider(390, 270)],
      devices: [{ id: "flood-01", markerId: "TRIAL-DEVICES-VALVE-01", channel: channel(230), basin: basin(230), flow: "south" }],
      startHint: "让水道隔在你和敌人之间，等它走进水道再放水。",
    },
    {
      id: "TRIAL-DEVICES-ENC-02",
      areaId: AREA_ID,
      eventId: "TRIAL-DEVICES-E02",
      trigger: { x: 530, y: 140, w: 370, h: 260 },
      enemies: [raider(870, 220), raider(870, 320)],
      devices: [
        { id: "flood-02", markerId: "TRIAL-DEVICES-VALVE-02", channel: channel(600), basin: basin(600), flow: "south" },
        { id: "flood-03", markerId: "TRIAL-DEVICES-VALVE-03", channel: channel(780), basin: basin(780), flow: "south" },
      ],
      startHint: "两边各有一条水道。",
    },
  ],
};
