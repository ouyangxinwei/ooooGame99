// node --test experiments/0217-swordsman-village-demo/tests/sim.test.js
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const read = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), "utf8");
const context = vm.createContext({});
vm.runInContext(`${read("map.js")}\n${read("sim.js")}`, context);
const { DemoMap, DemoSim } = vm.runInContext("({ DemoMap, DemoSim })", context);

function seeded(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}
const IDLE = { x: 0, y: 0 };

test("the stand-in player clears wave after wave and never stands in something solid", () => {
  for (const seed of [1, 2, 3, 6, 8, 12].map((n) => n * 7919)) {      // these once got stuck at a corner
    const sim = DemoSim.create(DemoMap, seeded(seed));
    for (let i = 0; i < 180 * 60; i += 1) {
      sim.step(1 / 60, IDLE);
      sim.events.length = 0;
      assert.ok(!sim.blocked(sim.hero.x, sim.hero.y), `seed ${seed}, step ${i}`);
      for (const f of sim.foes) assert.ok(DemoSim.KINDS[f.kind].flies || !sim.blocked(f.x, f.y), `seed ${seed}, step ${i}, ${f.kind}`);
    }
    assert.ok(sim.wave >= 7, `seed ${seed}: only wave ${sim.wave}`);
  }
});

function duel(kind) {
  const sim = DemoSim.create(DemoMap, seeded(7));
  sim.auto = false;
  sim.pause = 0;
  sim.step(1 / 60, IDLE);
  sim.foes = [{ ...sim.foes[0], kind, x: sim.hero.x + 30, y: sim.hero.y, hp: DemoSim.KINDS[kind].hp, mode: "walk", cool: 0 }];
  return sim;
}
const run = (sim, secs, input) => { for (let i = 0; i < secs * 60; i += 1) sim.step(1 / 60, input); };

test("three presses make the three cuts and hurt what stands in front", () => {
  const sim = duel("beetle");
  sim.foes[0].cool = 99;
  run(sim, 1.2, { x: 0, y: 0, attack: true, face: 0 });
  assert.deepEqual([...sim.events.filter((e) => e.type === "act").map((e) => e.act).slice(0, 3)], ["slash", "cut2", "cut3"]);
  assert.ok(sim.events.some((e) => e.type === "hit"));
});

test("every kind of monster can hurt someone who does nothing", () => {
  for (const kind of Object.keys(DemoSim.KINDS)) {
    const sim = duel(kind);
    run(sim, 6, IDLE);
    assert.ok(sim.hero.hp < sim.hero.maxHp, kind);
  }
});

test("guarding towards the attack costs nothing", () => {
  const sim = duel("beetle");
  run(sim, 1.5, { x: 0, y: 0, guard: true, face: 0 });
  assert.equal(sim.hero.hp, sim.hero.maxHp);
  assert.ok(sim.events.some((e) => e.type === "block"));
});
