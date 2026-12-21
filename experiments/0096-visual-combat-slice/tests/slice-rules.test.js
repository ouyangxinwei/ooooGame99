// Rule tests of the 0096 slice: movement/collision, player attack and skill, monster behaviour,
// HP / hit / defeat, scene exits, determinism and read-only snapshots.
import assert from "node:assert/strict";
import { test } from "node:test";
import { deepFreeze } from "../../../game/core/freeze.js";
import { SLICE_CONFIG } from "../src/data/slice-config.js";
import { MONSTER_AI, OUTCOME, PLAYER_ACTION, createSliceState } from "../src/rules/slice-state.js";
import { stepSlice } from "../src/rules/slice-step.js";

const config = deepFreeze(structuredClone(SLICE_CONFIG));
const MAX_STEPS = 3000;

function withState(sceneId, patch) {
  const base = createSliceState(config, sceneId);
  return deepFreeze({
    ...base,
    ...patch,
    player: { ...base.player, ...(patch.player ?? {}) },
    monster: { ...base.monster, ...(patch.monster ?? {}) },
  });
}

function run(state, steps, intentsFor = () => []) {
  const events = [];
  let current = state;
  for (let i = 0; i < steps; i += 1) {
    const result = stepSlice(current, intentsFor(i, current), config);
    current = deepFreeze(result.state);
    events.push(...result.events);
  }
  return { state: current, events };
}

test("fresh scene state: full health, spawn positions, fighting", () => {
  const state = createSliceState(config, "clearing");
  assert.equal(state.player.hp, config.player.maxHp);
  assert.equal(state.monster.hp, config.monsterTypes.monster001.maxHp);
  assert.deepEqual([state.player.x, state.player.y], [90, 160]);
  assert.equal(state.outcome, OUTCOME.FIGHTING);
  assert.throws(() => createSliceState(config, "nowhere"), /Unknown slice scene/);
});

test("movement: player walks, faces the direction and is stopped by an obstacle", () => {
  // Rock obstacle at x 168..202, y 70..96. Start left of it on the same row, far from the monster.
  const start = withState("clearing", { player: { x: 150, y: 83 }, monster: { x: 420, y: 230 } });
  const { state } = run(start, 120, () => [{ type: "move", dx: 1, dy: 0 }]);
  assert.equal(state.player.facing, "east");
  assert.equal(state.player.action, PLAYER_ACTION.WALK);
  assert.ok(state.player.x <= 168 - config.player.halfSize, `player crossed the rock: x=${state.player.x}`);
  assert.ok(state.player.x > 150, "player did not move");
  const idle = run(state, 1, () => [{ type: "move", dx: 0, dy: 0 }]).state;
  assert.equal(idle.player.action, PLAYER_ACTION.IDLE);
});

test("normal attack hits only when the monster is inside the attack rectangle", () => {
  const near = withState("clearing", { player: { x: 300, y: 140, facing: "east" }, monster: { x: 318, y: 140, ai: MONSTER_AI.HURT } });
  const hit = run(near, config.player.attack.windupSteps + 1, (i) => (i === 0 ? [{ type: "attack" }] : []));
  assert.equal(hit.state.monster.hp, config.monsterTypes.monster001.maxHp - config.player.attack.damage);
  assert.ok(hit.events.some((e) => e.type === "attack-hit" && e.target === "monster"));

  const far = withState("clearing", { player: { x: 200, y: 140, facing: "east" }, monster: { x: 318, y: 140, ai: MONSTER_AI.HURT } });
  const miss = run(far, config.player.attack.windupSteps + 1, (i) => (i === 0 ? [{ type: "attack" }] : []));
  assert.equal(miss.state.monster.hp, config.monsterTypes.monster001.maxHp);
  assert.ok(miss.events.some((e) => e.type === "attack-missed" && e.actor === "player"));

  const wrongFacing = withState("clearing", { player: { x: 300, y: 140, facing: "west" }, monster: { x: 318, y: 140, ai: MONSTER_AI.HURT } });
  const back = run(wrongFacing, config.player.attack.windupSteps + 1, (i) => (i === 0 ? [{ type: "attack" }] : []));
  assert.equal(back.state.monster.hp, config.monsterTypes.monster001.maxHp, "attack behind the player must not hit");
});

test("attack locks movement until it ends; skill respects its cooldown", () => {
  const start = withState("clearing", { player: { x: 100, y: 160 }, monster: { x: 420, y: 230 } });
  const { attack } = config.player;
  const total = attack.windupSteps + attack.activeSteps + attack.recoverySteps;
  const during = run(start, 5, (i) => (i === 0 ? [{ type: "attack" }] : [{ type: "move", dx: 1, dy: 0 }]));
  assert.equal(during.state.player.action, PLAYER_ACTION.ATTACK);
  assert.equal(during.state.player.x, 100, "player moved while attacking");
  // Step 1 starts the swing; it ends (idle) on step total + 1; the next press starts a new swing.
  const ended = run(start, total + 1, () => [{ type: "attack" }]);
  assert.equal(ended.state.player.action, PLAYER_ACTION.IDLE);
  const again = run(start, total + 2, () => [{ type: "attack" }]);
  assert.equal(again.state.player.action, PLAYER_ACTION.ATTACK, "the next swing starts only after recovery");
  assert.equal(again.state.player.actionSteps, 0);

  const skilled = run(start, 1, () => [{ type: "skill" }]).state;
  assert.equal(skilled.player.action, PLAYER_ACTION.SKILL);
  assert.equal(skilled.player.skillCooldown, config.player.skill.cooldownSteps);
  const { skill } = config.player;
  const skillDone = run(skilled, skill.windupSteps + skill.activeSteps + skill.recoverySteps + 1, () => [{ type: "skill" }]).state;
  assert.notEqual(skillDone.player.action, PLAYER_ACTION.SKILL, "skill restarted during cooldown");
});

test("skill damages a monster inside its radius regardless of facing", () => {
  const start = withState("clearing", { player: { x: 300, y: 140, facing: "west" }, monster: { x: 330, y: 150, ai: MONSTER_AI.HURT } });
  const { state, events } = run(start, config.player.skill.windupSteps + 1, (i) => (i === 0 ? [{ type: "skill" }] : []));
  assert.equal(state.monster.hp, config.monsterTypes.monster001.maxHp - config.player.skill.damage);
  assert.deepEqual(events.filter((e) => ["skill-started", "skill-effect", "attack-hit"].includes(e.type)).map((e) => e.type),
    ["skill-started", "skill-effect", "attack-hit"]);
});

test("monster: idle until the player is near, then chases, telegraphs and strikes", () => {
  const type = config.monsterTypes.monster001;
  const calm = run(withState("clearing", { player: { x: 60, y: 230 } }), 30).state;
  assert.equal(calm.monster.ai, MONSTER_AI.IDLE, "monster aggroed from too far");

  const start = withState("clearing", { player: { x: 260, y: 140 } });
  const { state, events } = run(start, 400);
  const order = events.filter((e) => e.type === "monster-ai-changed").map((e) => e.to);
  assert.deepEqual(order.slice(0, 4), [MONSTER_AI.CHASE, MONSTER_AI.WINDUP, MONSTER_AI.STRIKE, MONSTER_AI.RECOVER]);
  assert.ok(state.player.hp < config.player.maxHp, "standing still must be punished");
  assert.ok(events.some((e) => e.type === "actor-hit" && e.actor === "player"));
  assert.ok(type.windupSteps > 0);
});

test("player can dodge a telegraphed strike by leaving the circle during the windup", () => {
  const start = withState("clearing", { player: { x: 300, y: 140 }, monster: { x: 300 + 20, y: 140, ai: MONSTER_AI.CHASE } });
  let windupSeen = false;
  const { events, state } = run(start, 80, (i, s) => {
    if (s.monster.ai === MONSTER_AI.WINDUP) windupSeen = true;
    return windupSeen ? [{ type: "move", dx: -1, dy: 0 }] : [];
  });
  assert.ok(windupSeen);
  assert.equal(state.player.hp, config.player.maxHp, "dodged strike still hurt");
  assert.ok(events.some((e) => e.type === "attack-missed" && e.actor === "monster"));
});

test("a full fight: attacking until the monster dies gives victory and the death state", () => {
  let state = withState("clearing", { player: { x: 300, y: 140, facing: "east" }, monster: { x: 318, y: 140 } });
  const events = [];
  for (let i = 0; i < MAX_STEPS && state.outcome === OUTCOME.FIGHTING; i += 1) {
    const intents = [{ type: "attack" }];
    // Face the monster: rules decide facing from movement, so tap toward it when idle.
    if (state.player.action === PLAYER_ACTION.IDLE && state.player.facing !== (state.monster.x > state.player.x ? "east" : "west")) {
      intents.unshift({ type: "move", dx: Math.sign(state.monster.x - state.player.x), dy: 0 });
    }
    const result = stepSlice(state, intents, config);
    state = deepFreeze(result.state);
    events.push(...result.events);
  }
  assert.equal(state.outcome, OUTCOME.VICTORY, `fight did not end in victory: player hp=${state.player.hp}, monster hp=${state.monster.hp}`);
  assert.equal(state.monster.hp, 0);
  assert.equal(state.monster.ai, MONSTER_AI.DEAD);
  assert.ok(events.some((e) => e.type === "actor-defeated" && e.actor === "monster"));
  const after = run(state, 120, () => [{ type: "attack" }]).state;
  assert.equal(after.monster.hp, 0, "a dead monster takes no further damage");
  assert.equal(after.monster.ai, MONSTER_AI.DEAD);
});

test("player defeat: HP reaches 0, death state, no more movement or exits", () => {
  const start = withState("clearing", { player: { x: 300, y: 140, hp: 1 }, monster: { x: 318, y: 140, ai: MONSTER_AI.CHASE } });
  const { state, events } = run(start, 200);
  assert.equal(state.outcome, OUTCOME.DEFEAT);
  assert.equal(state.player.action, PLAYER_ACTION.DEATH);
  assert.ok(events.some((e) => e.type === "actor-defeated" && e.actor === "player"));
  const after = run(state, 30, () => [{ type: "move", dx: 1, dy: 0 }]).state;
  assert.equal(after.player.x, state.player.x);
  assert.equal(after.monster.ai, MONSTER_AI.IDLE, "monster stops attacking a defeated player");
});

test("scene exit requests the next scene and freezes the step until app replaces the state", () => {
  const start = withState("clearing", { player: { x: 440, y: 153, facing: "east" }, monster: { ai: MONSTER_AI.DEAD, hp: 0 } });
  const { state, events } = run(start, 60, () => [{ type: "move", dx: 1, dy: 0 }]);
  assert.deepEqual(state.pendingSceneChange, { toSceneId: "ruins" });
  assert.deepEqual(events.filter((e) => e.type === "scene-change-requested"), [{ type: "scene-change-requested", from: "clearing", to: "ruins" }]);
  const frozen = stepSlice(state, [{ type: "move", dx: 1, dy: 0 }], config);
  assert.equal(frozen.state, state);

  const ruins = createSliceState(config, "ruins");
  assert.equal(ruins.sceneId, "ruins");
  assert.equal(ruins.pendingSceneChange, null);
  assert.equal(ruins.monster.hp, config.monsterTypes.monster001.maxHp, "scene entry must reset the monster");
});

test("same start and intents give the same final state (deterministic)", () => {
  const script = (i) => {
    if (i % 50 === 10) return [{ type: "attack" }];
    if (i === 90) return [{ type: "skill" }];
    return [{ type: "move", dx: i % 120 < 60 ? 1 : -1, dy: i % 80 < 40 ? 0 : 1 }];
  };
  const a = run(createSliceState(config, "clearing"), 900, script).state;
  const b = run(createSliceState(config, "clearing"), 900, script).state;
  assert.deepEqual(a, b);
});

test("rules never mutate the frozen input state and reject unknown intents", () => {
  const start = withState("clearing", {});
  assert.doesNotThrow(() => run(start, 200, () => [{ type: "attack" }, { type: "move", dx: 1, dy: 1 }]));
  assert.throws(() => stepSlice(start, [{ type: "teleport" }], config), /Unknown slice intent/);
});
