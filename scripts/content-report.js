/**
 * @module scripts/content-report
 * Responsibility: what `npm run check` tells about the game's content (0150): problems, things nobody can meet,
 *   and the table of all numbers.
 * Owns state: none.
 * Public API: findProblems(data, hasFile) -> string[], findUnused(data) -> string[], createNumberTable(data) -> string
 * Depends on: game/rules/data-check, game/rules/data-check-references
 *
 * The same check of the data runs when the game starts; this adds what only the files on disk can tell.
 */
import { validateGameData } from "../game/rules/data-check.js";
import { findUnfinished } from "../game/rules/data-check-references.js";

const STEPS_PER_SECOND = 60;

/** @param {(file: string) => boolean} hasFile Whether a file named in the data is there, relative to game/. */
export function findProblems(data, hasFile) {
  const problems = [];
  try {
    validateGameData(data);
  } catch (error) {
    problems.push(...(error.context?.problems ?? [error.message]));
  }
  const files = [data.assets, data.sounds, data.soundLoops].flatMap((part) => Object.values(part ?? {})).filter(({ file, quality }) => file !== undefined && quality !== "planned");
  for (const { id, file } of files) if (!hasFile(file)) problems.push(`${id}: file ${file} is missing`);
  return problems;
}

/** Content that is complete but never appears; often intended (a shop without a merchant), so only a note. */
export function findUnused(data) {
  const notes = findUnfinished(data);
  const note = (kind, all, used) => {
    for (const id of Object.keys(all)) if (!used.has(id)) notes.push(`${kind} ${id}`);
  };
  const rewards = Object.values(data.rewards);
  const encounters = Object.values(data.encounters);
  const stages = Object.values(data.interactables);
  const shops = new Set(stages.map(({ shopId }) => shopId).filter(Boolean));
  const present = new Set(encounters.flatMap(({ enemies }) => enemies.map((enemy) => enemy.typeId)));
  const owned = new Set([
    // The reward of an enemy that never appears cannot be had.
    ...rewards.filter(({ id }) => !data.enemyTypes[id] || present.has(id)).flatMap(({ items = {} }) => Object.keys(items)),
    ...Object.keys(data.config.startItems),
    ...[...shops].flatMap((id) => Object.keys(data.shops[id].stock)),
    data.config.startBuild.weaponId,
    ...Object.values(data.config.startBuild.equipment ?? {}),
  ]);
  const entries = data.skillTree.flatMap((path) => path.entries);
  note("商店没有商人", data.shops, shops);
  note("武器得不到", data.weapons, owned);
  note("装备得不到", data.equipment, owned);
  note("物品得不到", data.items, owned);
  note("技能用不到", data.skills, new Set([...Object.values(data.weapons).filter(({ id }) => owned.has(id)).map(({ skillId }) => skillId), ...entries.map(({ id }) => id)]));
  note("敌人没有出场", data.enemyTypes, present);
  note("声音没有触发条件", data.sounds, new Set(data.soundCues.map(({ sound }) => sound)));
  // The first cue that fits is played, so one behind a more general cue of the same event never is.
  data.soundCues.forEach((cue, index) => {
    const covers = ({ event, when = {} }) => event === cue.event && Object.entries(when).every(([key, value]) => cue.when?.[key] === value);
    if (data.soundCues.slice(0, index).some(covers)) notes.push(`声音条件轮不到 ${cue.sound}（${cue.event}）`);
  });
  return notes;
}

/** The numbers of fights, growth and trade, in one page of Markdown. Sizes and positions stay in the data. */
export function createNumberTable(data) {
  const { config } = data;
  const nameOf = (id) => (data.items[id] ?? data.weapons[id] ?? data.equipment[id])?.name ?? id;
  const goods = (items = {}) => Object.entries(items).map(([id, count]) => `${nameOf(id)}×${count}`).join("、") || "—";
  const prices = (items) => Object.entries(items).map(([id, price]) => `${nameOf(id)} ${price}`).join("、") || "—";
  const sourceName = (id) => (data.enemyTypes[id] ? `击败${data.enemyTypes[id].name}` : `${data.interactables[data.events[id].targetId]?.name ?? "事件"}（${id}）`);
  const rewards = Object.values(data.rewards);
  const modifiers = (values) => Object.entries(values).map(([key, value]) => `${STAT_NAMES[key] ?? key} ${value > 0 ? "+" : ""}${value}`).join("、") || "—";

  return `${[
    "# 数值总表",
    "",
    "本文件由 `npm run check -- --write` 生成，**不要手工修改**。数值在 `game/data/` 里改，改完重新生成。规则和含义以 `design/` 为准。只列战斗、成长和交易的主要数值。时间单位是秒，距离单位是地图坐标。",
    "",
    "## 主角",
    "",
    ...table(["移动速度", "生命", "受伤后无敌", "开始时的武器", "开始时的物品"], [[config.playerSpeed, config.combat.playerHp, seconds(config.combat.playerInvulnSteps), nameOf(config.startBuild.weaponId), goods(config.startItems)]]),
    "## 等级",
    "",
    ...table(["等级", "需要的总经验", "比 1 级多", "技能点共"], data.levels.map(({ level, exp, modifiers: m }) => [level, exp, modifiers(m), level - 1])),
    "## 武器和技能",
    "",
    ...table(["名称", "伤害", "距离", "宽度", "出手", "收招", "技能"], [
      ...Object.values(data.weapons).map((w) => [w.name, w.attackDamage, w.attackReach, w.attackWidth, seconds(w.attackWindupSteps), seconds(w.attackRecoverySteps), data.skills[w.skillId]?.name ?? "—"]),
    ]),
    ...table(["技能", "气力", "伤害", "距离", "宽度", "出手", "收招", "效果"], Object.values(data.skills).map((s) => [s.name, s.staminaCost, ...(s.action === "attack" ? [`武器 ${s.damageBonus >= 0 ? "+" : ""}${s.damageBonus}`, s.attackReach ?? "同武器", s.attackWidth ?? "同武器", seconds(s.attackWindupSteps), seconds(s.attackRecoverySteps), effect(s.effect)] : ["—", "—", "—", "—", "—", effect(s)])])),
    ...table(["气力上限", "恢复 1 点", "两次技能至少隔"], [[config.combat.staminaMax, seconds(config.combat.staminaRegenSteps), seconds(config.combat.skillGapSteps)]]),
    ...table(["方向", "学会", "效果"], data.skillTree.flatMap((path) => path.entries.map((e) => [path.name, data.skills[e.id]?.name ?? e.name, data.skills[e.id] ? "技能" : [e.modifiers && modifiers(e.modifiers), ...Object.entries(e.skillChanges ?? {}).map(([id, change]) => `${data.skills[id].name} ${modifiers(change)}`)].filter(Boolean).join("；")]))),
    ...table(["武器升级", "第几级", "材料", "效果"], Object.values(data.weapons).flatMap((w) => (w.upgrades ?? []).map(({ cost, modifiers: m }, index) => [w.name, index + 1, goods(cost), modifiers(m)]))),
    "## 装备和物品",
    "",
    ...table(["名称", "类别", "效果"], [
      ...Object.values(data.equipment).map((e) => [e.name, "装备", modifiers(e.modifiers)]),
      ...Object.values(data.items).map((i) => [i.name, i.id === config.currencyItemId ? "货币" : "物品", effect(i.use)]),
    ]),
    "## 敌人",
    "",
    ...table(["名称", "生命", "伤害", "速度", "收招后至少再等", "打中主角后的硬直", "生命剩多少时换招式", "用基础攻击要打中几次"], Object.values(data.enemyTypes).map((e) => [e.name, e.forms ? e.forms.map(({ hp }) => hp).join("+") : e.hp, e.damage, e.speed, seconds(e.cooldownSteps), e.hitRecoverySteps === undefined ? "—" : seconds(e.hitRecoverySteps), e.lateHp ?? "—", Math.ceil((e.forms ?? [e]).reduce((sum, { hp }) => sum + hp, 0) / data.weapons[config.startBuild.weaponId].attackDamage)])),
    ...table(["敌人", "招式", "多近时出招", "预警", "挥击", "判定半径", "硬直"], Object.values(data.enemyTypes).flatMap((e) => Object.entries(e.attacks ?? { "普通攻击": e }).map(([name, a]) => [e.name, ATTACK_NAMES[name] ?? name, a.attackStartDistance, seconds(a.windupSteps), seconds(a.strikeSteps), a.laneLength ? `长 ${a.laneLength}、宽 ${a.laneWidth}` : a.telegraphRadius, a.chained ? "—" : seconds(a.recoverySteps)]))),
    "## 奖励",
    "",
    ...table(["来源", "经验", "物品"], [
      ...rewards.map(({ id, exp = 0, items }) => [sourceName(id), exp, goods(items)]),
      ["全部拿到", rewards.reduce((sum, { exp = 0 }) => sum + exp, 0), "—"],
    ]),
    "## 商店",
    "",
    ...table(["名称", "卖出", "收购"], Object.values(data.shops).map(({ name, stock, buys }) => [name, prices(stock), prices(buys)])),
  ].join("\n").trimEnd()}\n`;
}

const STAT_NAMES = { maxHp: "生命", attackDamage: "伤害", attackReach: "距离", attackWidth: "宽度", attackWindupSteps: "出手步数", attackRecoverySteps: "收招步数", fightSpeedBonus: "战斗中走路 %", staminaRegenBonus: "气力恢复 %", healBonus: "草药恢复", staminaOnHit: "打中后气力", distance: "距离" };
const ATTACK_NAMES = { slam: "砸地", chainSlam: "连续砸地的第一下", quake: "震地", sweep: "横扫", push: "直推", rush: "冲涌", spout: "涌泉", ring: "合围" };

const EFFECTS = { heal: ({ amount }) => `恢复 ${amount} 点生命`, push: ({ distance }) => `推开 ${distance}`, dash: ({ distance, steps }) => `${seconds(steps)} 秒内前进 ${distance}`, brace: ({ steps }) => `${seconds(steps)} 秒内挡一次伤害` };

/** What an item or a skill does, from its numbers and not from its description. */
function effect(use) {
  if (!use) return "—";
  const { effect: name = use.kind ?? use.action, kind, ...numbers } = use;
  return EFFECTS[name]?.(use) ?? `${name} ${Object.values(numbers).join(" ")}`;
}

function seconds(steps) {
  return String(Number((steps / STEPS_PER_SECOND).toFixed(2)));
}

function table(head, rows) {
  const line = (cells) => `| ${cells.join(" | ")} |`;
  return [line(head), line(head.map(() => "---")), ...rows.map(line), ""];
}
