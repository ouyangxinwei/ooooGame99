import test from "node:test";
import assert from "node:assert/strict";
import { ENEMY_BEHAVIOURS, ENEMY_PHASE } from "../../game/rules/enemy-behaviours.js";
import { deepFreeze } from "../../game/core/freeze.js";
import { loadGameData } from "../fixtures/game-data.js";

const data = loadGameData();
const TYPE = data.enemyTypes["CH01-ENEMY-MELEE"];
const surroundings = deepFreeze({ player: { x: 380, y: 300 }, playerHalfSize: data.config.playerHalfSize, area: data.areas["CH01-A03"], flags: {} });
const start = deepFreeze({ typeId: TYPE.id, x: 400, y: 300, facing: "west", hp: 3, phase: "approach", phaseSteps: 0, cooldownSteps: 0, invulnSteps: 0, flashSteps: 0, telegraph: null });

const typeOf = (behaviour) => Object.values(data.enemyTypes).find((type) => type.behaviour === behaviour);

test("every behaviour keeps the contract: no change to its input or health, one strike with a marked area, repeatable", () => {
  for (const [name, behaviour] of Object.entries(ENEMY_BEHAVIOURS)) {
    const run = () => {
      let enemy = start;
      const steps = [];
      for (let i = 0; i < 400; i += 1) {
        const result = behaviour(enemy, typeOf(name), surroundings);
        assert.equal(result.enemy.hp, 3, name);
        assert.ok(Object.values(ENEMY_PHASE).includes(result.enemy.phase), name);
        if (result.strikes) assert.ok(result.enemy.telegraph, `${name}: a strike needs its marked area`);
        enemy = deepFreeze(result.enemy);
        steps.push(result);
      }
      return steps;
    };
    const steps = run();
    assert.ok(steps.some((s) => s.strikes), `${name} attacks`);
    assert.ok(!steps.some((s, i) => s.strikes && steps[i + 1]?.strikes), `${name}: judged in one step only`);
    assert.deepEqual(run(), steps, name);
  }
});
