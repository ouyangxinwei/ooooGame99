import test from "node:test";
import assert from "node:assert/strict";
import { loadGameData } from "../fixtures/game-data.js";

// 0091: approved copy and the enemy display name are data; these tests pin them so a later content edit
// cannot silently overwrite approved text or change combat numbers along with a name.
const data = loadGameData();
const linesOf = (id) => data.dialogues[id].lines.map(({ speaker, text }) => ({ speaker, text }));

test("A01-A03 copy matches the approved 0090 text (0091)", () => {
  assert.deepEqual(linesOf("CH01-DLG-001"), [
    {
      speaker: "伊芙",
      text: "最近从上游流下来的水越来越少。村里的水渠和农田都受到了影响，再这样下去，大家的日常用水也会越来越困难。",
    },
    { speaker: "伊芙", text: "你沿着干涸的河道往上游走，看看水是从哪里开始变少的。也许能找到问题的源头。" },
    {
      speaker: "伊芙",
      text: "我留在村里检查水渠和取水点，尽量维持现有的供水。等你查明上游的情况，再回来告诉我。",
    },
  ]);
  assert.deepEqual(linesOf("CH01-CLUE-001"), [
    {
      speaker: "观察",
      text: "河床已经干涸，岸边的石面上却还留着一片湿痕。痕迹沿着枯溪朝林间延伸，像是有水曾从这里经过。",
    },
  ]);
  // Producer revision of 0091: the greybox draws fallen timber and stone, not a sluice gate.
  assert.deepEqual(linesOf("CH01-CLUE-002"), [
    {
      speaker: "观察",
      text: "前方的岩石通道被倒下的木头和石块堵住。不远处有一处操作装置，一条连接线从装置延伸至堵塞处。",
    },
  ]);
});

test("the approved A04/A06 copy synced by 0088 is unchanged", () => {
  assert.deepEqual(linesOf("CH01-PERC-001"), [
    { speaker: "首次感知", text: "指尖触到核心的一瞬间，原本难以察觉的流动痕迹短暂显现。" },
    { speaker: "首次感知", text: "其中一段水流没有沿着旧槽道延续，在维护设施附近偏离了原来的路径。" },
  ]);
  assert.deepEqual(linesOf("CH01-DLG-002"), [
    { speaker: "伊芙", text: "水渠里终于重新有水了。村里的取水和田地，至少暂时不用像之前那样担心了。" },
    { speaker: "伊芙", text: "不过，恢复的只是旧水路上的一个节点。上游的问题还在，水量也还没有稳定下来。" },
    { speaker: "岚", text: "我继续沿着旧水路往上游查。" },
    { speaker: "伊芙", text: "村里的水道交给我。你继续往上游查吧。" },
  ]);
  assert.deepEqual(linesOf("CH01-CLUE-003"), [
    { speaker: "观察", text: "路标指向旧水路的上游。沿着这条路继续前进，便会接近古代城市。" },
  ]);
});

test("the forest enemy has its approved name and unchanged id and combat numbers (0091)", () => {
  const enemy = data.enemyTypes["CH01-ENEMY-MELEE"];
  assert.deepEqual(
    { ...enemy },
    {
      id: "CH01-ENEMY-MELEE",
      name: "林间袭击者",
      sprite: "enemy.forest-raider",
      behaviour: "melee",
      hp: 3,
      speed: 60,
      halfSize: 10,
      attackStartDistance: 34,
      telegraphOffset: 22,
      telegraphRadius: 22,
      windupSteps: 40,
      strikeSteps: 8,
      recoverySteps: 45,
      cooldownSteps: 30,
      damage: 1,
      invulnSteps: 10,
    },
  );
  assert.equal(data.encounters["CH01-ENC-FOREST"].enemies[0].typeId, "CH01-ENEMY-MELEE");
});
