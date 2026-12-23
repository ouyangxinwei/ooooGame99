// 0152: skill points, the learned skills in a fight, and stamina (character build design sections 12.2 to 12.4).
import assert from "node:assert/strict";
import test from "node:test";
import { RULE_EVENT } from "../../game/rules/constants.js";
import { createAttackIntent, createCarriedSkillIntent, createMoveIntent, createSkillIntent, createSkillTreeIntent, createUseItemIntent } from "../../game/rules/intents.js";
import { getEncounterView, getFightActions } from "../../game/rules/queries.js";
import { getSkillPoints, getSkillTreeView } from "../../game/rules/skill-tree.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";
import { loadGameData, withChanges } from "../fixtures/game-data.js";

const real = loadGameData();
const [STRIKE, STEP, ANSWER] = real.skillTree.map(({ entries }) => entries.map(({ id }) => id));
const HERB = "item.herb-pouch";

function stateWith(build = {}, items = {}) {
  const state = createInitialState({ data: real, checkpointId: "CH01-CP04", seed: 1 });
  Object.assign(state.player, { x: 380, y: 300, facing: "east", items });
  Object.assign(state.player.build, build);
  return state;
}
/** A fight with learned skills; the enemy stands at 410,300 and waits out a long recovery. */
function fight(learnedSkills, { carriedSkillId = null, enemy = {}, fighter = {}, items = {}, weaponId = "weapon.basic" } = {}) {
  const state = stateWith({ level: 7, exp: 155, learnedSkills, carriedSkillId, weaponId }, items);
  state.events["CH01-E004"] = { status: "in_progress" };
  state.world = { encounter: {
    id: "CH01-ENC-FOREST",
    status: "active",
    player: { hp: 3, attackPhase: "none", attackSteps: 0, invulnSteps: 0, flashSteps: 0, ...fighter },
    enemies: [{ typeId: "CH01-ENEMY-MELEE", x: 410, y: 300, facing: "west", hp: 3, phase: "recovery", phaseSteps: -5000, cooldownSteps: 500, invulnSteps: 0, flashSteps: 0, telegraph: null, ...enemy }],
    turn: null,
  } };
  return state;
}
const step = (state, intents = [], data = real) => stepGame(state, { intents, autopilot: state.autopilot }, data);
function run(state, steps, intentsAt = () => [], data = real) {
  const events = [];
  for (let i = 0; i < steps; i += 1) {
    const result = step(state, intentsAt(i), data);
    state = result.state;
    events.push(...result.events);
  }
  return { state, events, fighter: state.world.encounter?.player, enemy: state.world.encounter?.enemies[0] };
}
const first = (...intents) => (i) => (i === 0 ? intents : []);
const of = (events, type) => events.filter((e) => e.type === type);
const learn = (state, id) => step(state, [createSkillTreeIntent("learn", id)]);
const stamina = (state) => getEncounterView(state, real).player.stamina?.value;

test("each level gives a point; paths are learned from the top; everything can be given back", () => {
  let state = stateWith({ level: 3, exp: 25 });
  // Outside the place where the fight starts.
  state.player.x = 100;
  const reasonOf = (id) => of(learn(state, id).events, RULE_EVENT.SKILL_TREE_REJECTED)[0].context.reason;
  assert.equal(getSkillPoints(state.player.build), 2);
  assert.equal(reasonOf("skill.dash"), "order");
  assert.equal(reasonOf("__proto__"), "unknown");
  for (const id of STEP.slice(0, 2)) ({ state } = learn(state, id));
  assert.deepEqual(state.player.build.learnedSkills, STEP.slice(0, 2));
  assert.equal(state.player.build.carriedSkillId, "skill.dash", "the first skill is taken along at once");
  assert.equal(reasonOf(STEP[2]), "no_points");
  assert.equal(reasonOf(STEP[0]), "already_learned");
  ({ state } = step(state, [createSkillTreeIntent("reset")]));
  assert.deepEqual([state.player.build.learnedSkills, state.player.build.carriedSkillId, getSkillPoints(state.player.build)], [[], null, 2]);
});

test("one of several learned skills is chosen outside a fight, never in one", () => {
  const learnedSkills = [...STEP.slice(0, 2), ...ANSWER.slice(0, 2)];
  const before = stateWith({ level: 7, learnedSkills, carriedSkillId: "skill.dash" });
  assert.equal(step(before, [createSkillTreeIntent("carry", "skill.brace")]).state.player.build.carriedSkillId, "skill.brace");
  for (const id of ["skill.heavy-blow", STEP[0], "skill.dash"]) assert.equal(step(before, [createSkillTreeIntent("carry", id)]).state.player.build.carriedSkillId, "skill.dash", id);
  const fighting = fight(learnedSkills, { carriedSkillId: "skill.dash" });
  for (const intent of [createSkillTreeIntent("carry", "skill.brace"), createSkillTreeIntent("reset"), createSkillTreeIntent("learn", STRIKE[0])]) {
    const result = step(fighting, [intent]);
    assert.equal(of(result.events, RULE_EVENT.SKILL_TREE_REJECTED)[0].context.reason, "encounter_active");
    assert.deepEqual(result.state.player.build, fighting.player.build);
  }
});

test("the page tells the points, the way to the next one and why something cannot be learned", () => {
  const view = getSkillTreeView(stateWith({ level: 2, exp: 20, learnedSkills: [STRIKE[0]] }).player, real);
  assert.deepEqual([view.points, view.next], [0, { level: 3, exp: 5 }]);
  assert.deepEqual(view.paths[0].entries.map(({ name, problem }) => [name, problem]), [["利落收招", "already_learned"], ["重击", "no_points"], ["乘势", "order"]]);
  assert.equal(getSkillTreeView(stateWith({ level: 7, exp: 200 }).player, real).next, null);
});

test("the heavy blow is slow, hits one harder with the weapon's own area, and costs 5", () => {
  for (const weaponId of ["weapon.basic", "weapon.gauging-pole"]) {
    const start = fight(STRIKE.slice(0, 2), { carriedSkillId: "skill.heavy-blow", weaponId, items: { "weapon.gauging-pole": 1 } });
    const begun = run(start, 1, first(createCarriedSkillIntent()));
    assert.equal(stamina(begun.state), 5);
    assert.equal(getEncounterView(begun.state, real).player.attackRect.w, real.weapons[weaponId].attackReach);
    assert.equal(run(begun.state, 17).enemy.hp, 3);
    const hit = run(begun.state, 18);
    assert.equal(hit.enemy.hp, 1);
    assert.equal(run(hit.state, 19).fighter.attackPhase, "recovery");
    assert.equal(run(hit.state, 20).fighter.attackPhase, "none");
  }
});

test("quick recovery is for the plain attack only; momentum gives 2 points back, but only for a hit", () => {
  const free = (state, intent) => {
    let result = step(state, [intent]);
    let steps = 0;
    while (result.state.world.encounter.player.attackPhase !== "none") { result = step(result.state); steps += 1; }
    return steps;
  };
  const plain = free(fight([]), createAttackIntent());
  assert.equal(free(fight([STRIKE[0]]), createAttackIntent()), plain - 2);
  const heavy = (learned, enemy) => run(fight(learned, { carriedSkillId: "skill.heavy-blow", enemy }), 19, first(createCarriedSkillIntent()));
  const [without, hit, missed] = [heavy(STRIKE.slice(0, 2)), heavy(STRIKE), heavy(STRIKE, { x: 600 })].map(({ state }) => stamina(state));
  assert.equal(Math.round((hit - without) * 100), 200);
  assert.equal(missed, without);
  // A blow that is stopped is no hit, and gives nothing back.
  const closed = withChanges((c) => { c.enemyTypes["CH01-ENEMY-MELEE"].hurtPhases = ["strike"]; });
  const blocked = run(fight(STRIKE, { carriedSkillId: "skill.heavy-blow" }), 19, first(createCarriedSkillIntent()), closed);
  assert.ok(of(blocked.events, RULE_EVENT.COMBAT_BLOCKED).length === 1);
  assert.equal(stamina(blocked.state), without);
});

test("light step walks 10% faster, and only in a fight", () => {
  const walk = (state) => step(state, [createMoveIntent(-1, 0)]).state.player.x - state.player.x;
  assert.ok(Math.abs(walk(fight([STEP[0]])) / walk(fight([])) - 1.1) < 1e-9);
  const calm = (learnedSkills) => { const state = stateWith({ level: 7, learnedSkills }); state.player.x = 100; return state; };
  assert.equal(walk(calm([STEP[0]])), walk(calm([])));
});

test("a dash goes where the player pushes or looks, goes on by itself, can be hurt and stops at a wall", () => {
  const dash = (options, intents, data = real, learned = STEP.slice(0, 2)) => run(fight(learned, { carriedSkillId: "skill.dash", ...options }), 40, first(...intents), data);
  const looked = dash({}, [createCarriedSkillIntent()]);
  assert.equal(looked.state.player.x, 440);
  assert.equal(dash({}, [createCarriedSkillIntent()], real, STEP).state.player.x, 465, "the long dash");
  const pushed = dash({}, [createMoveIntent(0, 1), createCarriedSkillIntent()]);
  assert.ok(Math.abs(pushed.state.player.y - 361.65) < 0.01, "one step of walking and the dash");
  assert.equal(pushed.state.player.facing, "south");
  // A stick pushed only a little gives the whole dash.
  const light = dash({}, [createMoveIntent(0, 0.2), createCarriedSkillIntent()]);
  assert.ok(Math.abs(light.state.player.y - 360.33) < 0.01, String(light.state.player.y));
  // Nothing else can be done on the way.
  const busy = run(fight(STEP.slice(0, 2), { carriedSkillId: "skill.dash" }), 8, (i) => (i === 0 ? [createCarriedSkillIntent()] : [createMoveIntent(0, 1), createAttackIntent()]));
  assert.equal(busy.state.player.y, 300);
  assert.equal(of(busy.events, RULE_EVENT.ATTACK_STARTED).length, 0);
  const walled = withChanges((c) => c.areas["CH01-A03"].obstacles.push({ id: "test-wall", x: 410, y: 280, w: 4, h: 40 }));
  const stopped = dash({}, [createCarriedSkillIntent()], walled);
  assert.ok(stopped.state.player.x <= 402 && stopped.state.player.x > 395, String(stopped.state.player.x));
  assert.equal(stopped.fighter.dash, undefined);
  const struck = dash({ enemy: { phase: "windup", phaseSteps: real.enemyTypes["CH01-ENEMY-MELEE"].windupSteps - 4, telegraph: { x: 400, y: 300, radius: 60 } } }, [createCarriedSkillIntent()]);
  assert.equal(struck.fighter.hp, 2);
});

test("bracing stops the next damage once, within one and a half seconds", () => {
  const { windupSteps } = real.enemyTypes["CH01-ENEMY-MELEE"];
  const struckAfter = (steps) => run(fight(ANSWER.slice(0, 2), { carriedSkillId: "skill.brace", enemy: { phase: "windup", phaseSteps: windupSteps - steps, telegraph: { x: 380, y: 300, radius: 60 } } }), steps + 3, first(createCarriedSkillIntent()));
  const kept = struckAfter(30);
  assert.equal(kept.fighter.hp, 3);
  assert.equal(kept.fighter.braceSteps, 0, "used up");
  assert.deepEqual(of(kept.events, RULE_EVENT.COMBAT_BLOCKED).map(({ context }) => context.target), ["player"]);
  assert.equal(getEncounterView(kept.state, real).player.blocking, true);
  const { state } = run(fight(ANSWER.slice(0, 2), { carriedSkillId: "skill.brace" }), 46, first(createCarriedSkillIntent()));
  const { braced } = getEncounterView(state, real).player;
  assert.ok(braced > 0.45 && braced < 0.55, `about half is left after 46 of 90 steps: ${braced}`);
  assert.equal(struckAfter(86).fighter.hp, 3);
  assert.equal(struckAfter(100).fighter.hp, 2, "too early");
});

test("stamina comes back one point a second, a quarter faster with steady breath, and never above the most", () => {
  const after = (learned, steps) => stamina(run(fight(learned, { carriedSkillId: "skill.brace" }), steps + 1, first(createCarriedSkillIntent())).state);
  assert.equal(after(ANSWER.slice(0, 2), 0), 4);
  assert.equal(after(ANSWER.slice(0, 2), 240), 9, "both learned: five points in four seconds");
  const plain = withChanges((c) => { c.skillTree[2].entries[0].modifiers = {}; });
  const { state } = run(fight(ANSWER.slice(0, 2), { carriedSkillId: "skill.brace" }), 241, first(createCarriedSkillIntent()), plain);
  assert.equal(getEncounterView(state, plain).player.stamina.value, 8);
  assert.equal(after(ANSWER.slice(0, 2), 1000), 10);
});

test("the weapon's skill and the learned one share the stamina and the pause; too little is said and costs nothing", () => {
  const start = fight(STEP.slice(0, 2), { carriedSkillId: "skill.dash", weaponId: "weapon.gauging-pole", items: { "weapon.gauging-pole": 1 }, fighter: { stamina: 2 * 6000 } });
  assert.deepEqual(getFightActions(start, real).skill, { name: "横杆推击", problem: "no_stamina" });
  const refused = step(start, [createSkillIntent()]);
  assert.deepEqual(of(refused.events, RULE_EVENT.SKILL_REJECTED).map(({ context }) => context.reason), ["no_stamina"]);
  assert.ok(stamina(refused.state) > 2);
  start.world.encounter.player.stamina = 60000;
  const dashed = run(start, 30, first(createCarriedSkillIntent()));
  assert.equal(getFightActions(dashed.state, real).skill.problem, "too_soon");
  assert.equal(of(run(dashed.state, 40, () => [createSkillIntent()]).events, RULE_EVENT.SKILL_STARTED).length, 1);
});

test("without a skill there is no stamina to show and the key does nothing; herb lore heals one more", () => {
  const { state, events } = step(fight([]), [createCarriedSkillIntent()]);
  assert.equal(getEncounterView(state, real).player.stamina, null);
  assert.equal(of(events, RULE_EVENT.SKILL_REJECTED).length, 0);
  assert.equal(step(fight([]), [createAttackIntent(), createCarriedSkillIntent(), createSkillIntent()]).state.world.encounter.player.attackPhase, "windup", "an attack in the same step still comes");
  const heal = (learned) => step(fight(learned, { items: { [HERB]: 1 }, fighter: { hp: 1 } }), [createUseItemIntent(HERB)]).state.world.encounter.player.hp;
  assert.deepEqual([heal([]), heal(ANSWER)], [2, 3]);
});
