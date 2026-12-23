// Compares a chapter of the design with the game data; not a test file itself.
// Every function returns a list of problems, empty when both sides agree. Rows of the design marked
// "未实现" may be missing from the game; once the game has them, the mark must be removed.
import { readFileSync, readdirSync } from "node:fs";

const NOT_YET = "未实现";

/** Where the tables of each chapter stand. */
const SECTIONS = {
  "01": { talks: ["1. 主线", "2. 可选探索"], objectives: "4. 当前目标", quests: "1. 主线任务", events: ["2. 关键事件"], flags: ["3. 状态键"] },
  "02": { talks: ["1. 主线", "2. 可选内容"], objectives: "3. 当前目标", quests: "1. 任务", events: ["2. 主线事件", "3. 可选事件"], flags: ["6. 状态键"] },
  "04": { talks: ["1. 主线", "2. 可选内容"], objectives: "3. 当前目标", quests: "1. 任务", events: ["2. 主线事件", "3. 可选事件", "7. 其他编号"], flags: ["6. 状态键"] },
  "03": { talks: ["1. 主线", "2. 可选内容"], objectives: "3. 当前目标", quests: "1. 任务", events: ["2. 主线事件", "3. 可选事件"], flags: ["6. 状态键"] },
};

const CHAPTERS = ["CH01", "CH02", "CH03", "CH04"];

/** Only what belongs to one chapter, "CH01" for one. Things, weapons and the like stay as they are. */
export function ofChapter(data, chapter) {
  const others = CHAPTERS.filter((id) => id !== chapter);
  const isOwn = (id) => !others.some((other) => id.toUpperCase().replace(/^(PUZZLE[._]|HINTS\.)/, "").startsWith(other));
  const only = (table) => Object.fromEntries(Object.entries(table).filter(([id]) => isOwn(id)));
  const kept = { ...data };
  for (const name of ["areas", "dialogues", "objectives", "interactables", "events", "worldMaps", "encounters", "quests", "flags", "checkpoints", "puzzleHints"]) kept[name] = only(data[name]);
  const met = new Set(Object.values(kept.encounters).flatMap(({ enemies }) => enemies.map(({ typeId }) => typeId)));
  kept.rewards = Object.fromEntries(Object.entries(data.rewards).filter(([id]) => (data.enemyTypes[id] ? met.has(id) : isOwn(id))));
  return kept;
}

export function readDesign(chapter = "01") {
  const read = (name) => readFileSync(new URL(name.replace("chapter-NN", `chapter-${chapter}`), new URL(`../../design/03-level-design/chapter-${chapter}/`, import.meta.url)), "utf8").replaceAll("\r\n", "\n");
  const common = { sections: SECTIONS[chapter], texts: read("chapter-NN-texts-v1.0.md"), registry: read("chapter-NN-event-registry-v1.0.md") };
  if (chapter !== "01") return common;
  return {
    ...common,
    map: read("chapter-01-area-map-and-connections-v1.0.md"),
    build: read("../../02-gameplay/character-build-items-and-trade-v0.1.md"),
  };
}

/** The table rows (without header) of the section whose heading contains title, as lists of cells. */
export function tableRows(markdown, title) {
  const lines = markdown.split("\n");
  const start = lines.findIndex((line) => /^#+ /.test(line) && line.includes(title));
  if (start < 0) throw new Error(`design section not found: ${title}`);
  const rows = [];
  for (const line of lines.slice(start + 1)) {
    if (/^#+ /.test(line)) break;
    if (line.startsWith("|")) rows.push(line.split("|").slice(1, -1).map((cell) => cell.trim()));
  }
  if (rows.length < 3) throw new Error(`design section has no table: ${title}`);
  return rows.slice(2);
}

/** Compares two maps id -> text. planned: ids the design marks as not in the game yet. */
function compare(what, design, game, planned = new Set()) {
  const problems = [];
  for (const [id, text] of design) {
    if (!game.has(id)) {
      if (!planned.has(id)) problems.push(`${what} ${id}: 设计有，游戏没有`);
    } else if (planned.has(id)) problems.push(`${what} ${id}: 游戏已有，请去掉设计里的“${NOT_YET}”`);
    else if (game.get(id) !== text) problems.push(`${what} ${id}: 设计“${text}”，游戏“${game.get(id)}”`);
  }
  for (const id of game.keys()) if (!design.has(id)) problems.push(`${what} ${id}: 游戏有，设计没有`);
  return problems;
}

/** An id without its remark in brackets. */
const bare = (cell) => cell.replace(/（.*$/, "");
const isPlanned = (cells) => cells.some((cell) => cell.includes(NOT_YET));
const byId = (table, value) => new Map(Object.values(table).map((entry) => [entry.id, value(entry)]));

/** Dialogue and observation lines: speaker and exact text. A row without an id continues the one above. */
export function checkDialogues({ texts, sections }, data) {
  const design = new Map();
  const planned = new Set();
  let id = "";
  for (const cells of sections.talks.flatMap((title) => tableRows(texts, title))) {
    const found = cells[0].match(/^[A-Z0-9-]+/)?.[0];
    if (found) id = found;
    if (isPlanned(cells)) planned.add(id);
    design.set(id, [...(design.get(id) ?? []), `${cells[2]}：${cells[3]}`]);
  }
  const joined = new Map([...design].map(([key, lines]) => [key, lines.join(" / ")]));
  return compare("文本", joined, byId(data.dialogues, (d) => d.lines.map((line) => `${line.speaker}：${line.text}`).join(" / ")), planned);
}

export function checkObjectives({ texts, sections }, data) {
  const rows = tableRows(texts, sections.objectives);
  return compare("目标", new Map(rows.map(([id, text]) => [bare(id), text])), byId(data.objectives, (o) => o.label), new Set(rows.filter(isPlanned).map(([id]) => bare(id))));
}

export function checkItems({ texts }, data) {
  const game = new Map(Object.values(data.items).map((item) => [item.name, item.description]));
  return compare("物品", new Map(tableRows(texts, "5. 物品说明").map(([name, text]) => [name, text])), game);
}

/** Names and hints shown in the scene only have to appear somewhere in the text file. */
export function checkSceneTexts({ texts }, data) {
  return [...getSceneTexts(data)].filter((text) => !texts.includes(text)).map((text) => `画面文字“${text}”: 游戏有，设计没有`);
}

/** Why something cannot be done yet: every line written down is in the game, or marked. */
function checkRefusals(texts, data) {
  const shown = getSceneTexts(data);
  const table = texts.split("**还不能做时的说明**")[1].split("\n#")[0].split("\n\n**")[0];
  const rows = table.split("\n").filter((line) => line.startsWith("|")).slice(2).map((line) => line.split("|").slice(1, -1).map((cell) => cell.trim()));
  // The same words may stand at two places, one of them still to come.
  const done = new Set(rows.filter((cells) => !isPlanned(cells)).map(([, text]) => text));
  return rows.filter((cells) => (isPlanned(cells) ? shown.has(cells[1]) && !done.has(cells[1]) : !shown.has(cells[1]))).map(([where, text]) => `说明“${text}”（${where}）: 和“${NOT_YET}”不符`);
}

function getSceneTexts(data) {
  const shown = new Set();
  for (const area of Object.values(data.areas)) {
    for (const item of [...area.markers, ...(area.decor ?? []), ...(area.backdropDecor ?? [])]) if (item.label) shown.add(item.label);
  }
  for (const thing of Object.values(data.interactables)) shown.add(thing.name);
  const refusing = [...Object.values(data.events), ...Object.values(data.areas).flatMap((area) => area.exits)];
  for (const { refusalHints = [] } of refusing) for (const hint of refusalHints) shown.add(hint.text);
  for (const { closedWays = [] } of Object.values(data.areas)) for (const { text, first = [] } of closedWays) for (const one of [{ text }, ...first]) shown.add(one.text);
  for (const map of Object.values(data.worldMaps)) for (const node of map.nodes) for (const text of [node.name, ...(node.marks ?? []).flatMap((mark) => [mark.before, mark.after]).filter(Boolean)]) shown.add(text);
  for (const { startHint, doneHint } of Object.values(data.encounters)) for (const hint of [startHint, doneHint]) if (hint) shown.add(hint);
  return shown;
}

/** The reminder and the three lines for the diversion puzzle (section 3.1). */
export function checkPuzzleHints({ texts }, data) {
  const rows = tableRows(texts, "3.1 A04 导流谜题的分层提示");
  const [hint] = Object.values(data.puzzleHints);
  const game = new Map([["提醒", data.text.hints.puzzleReminder], ...hint.lines.map((line, index) => [`第 ${index + 1} 层`, line])]);
  return compare("谜题提示", new Map(rows.map(([name, text]) => [name, text])), game);
}

export function checkRegistry({ registry, sections }, data) {
  const quests = tableRows(registry, sections.quests);
  const events = sections.events.flatMap((title) => tableRows(registry, title));
  const flags = sections.flags.flatMap((title) => tableRows(registry, title));
  const ids = (rows, column) => new Map(rows.map((cells) => [cells[column], ""]));
  const planned = (rows, column) => new Set(rows.filter(isPlanned).map((cells) => cells[column]));
  return [
    ...compare("任务", new Map(quests.map(([id, name]) => [id, name])), byId(data.quests, (quest) => quest.name), planned(quests, 0)),
    ...compare("事件", ids(events, 0), byId(data.events, () => ""), planned(events, 0)),
    ...compare("状态键", ids(flags, 1), byId(data.flags, () => ""), planned(flags, 1)),
  ];
}

/** Rewards per event. An encounter's row stands for the reward of the enemy defeated in it. */
export function checkRewards({ registry }, data) {
  const names = new Map([data.items, data.weapons, data.equipment].flatMap((table) => Object.values(table)).map((thing) => [thing.id, thing.name]));
  const eventOf = new Map(Object.values(data.encounters).flatMap((encounter) => encounter.enemies.map((enemy) => [enemy.typeId, encounter.eventId])));
  const describe = (parts) => parts.sort().join("、");
  const game = new Map();
  for (const { id, exp, items } of Object.values(data.rewards)) {
    const parts = Object.entries(items ?? {}).map(([itemId, count]) => `${names.get(itemId)} ${count}`);
    if (exp) parts.push(`经验 ${exp}`);
    const key = eventOf.get(id) ?? id;
    game.set(key, describe([...(game.get(key)?.split("、") ?? []), ...parts]));
  }
  const rows = tableRows(registry, "2.1 事件奖励");
  const idOf = (cells) => cells[0].match(/^[A-Z0-9-]+/)[0];
  // A thing without a count means one.
  const design = new Map(rows.map((cells) => [idOf(cells), describe(cells[1].split("、").map((part) => (/ \d+$/.test(part) ? part : `${part} 1`)))]));
  return compare("奖励", design, game, new Set(rows.filter(isPlanned).map(idOf)));
}

export function checkCheckpoints({ map }, data) {
  const rows = tableRows(map, "3.1 存档点总表").map((cells) => [cells[0].match(/^(CP\d+) ([^（]+)/), isPlanned(cells)]);
  const design = new Map(rows.map(([match]) => [`CH01-${match[1]}`, match[2]]));
  return compare("存档点", design, byId(data.checkpoints, (c) => c.name), new Set(rows.filter(([, planned]) => planned).map(([match]) => `CH01-${match[1]}`)));
}

/** From chapter 2 on the checkpoints stand in the registry, and what an enemy gives under the enemy itself. */
export function checkLaterChapter({ texts, registry }, data) {
  const names = new Map([data.items, data.weapons, data.equipment].flatMap((table) => Object.values(table)).map((thing) => [thing.id, thing.name]));
  const parts = (text) => text.split("、").sort().join("、");
  const given = byId(data.rewards, ({ exp, items = {} }) => parts([...Object.entries(items).map(([id, count]) => `${names.get(id)} ${count}`), ...(exp ? [`经验 ${exp}`] : [])].join("、")));
  const table = (title) => {
    const rows = tableRows(registry, title);
    return [new Map(rows.map(([id, text]) => [bare(id), text])), new Set(rows.filter(isPlanned).map(([id]) => bare(id)))];
  };
  const [rewards, plannedRewards] = table("4. 奖励");
  const [checkpoints, plannedCheckpoints] = table("5. 存档点");
  const hintRows = tableRows(texts, "5. 谜题提示");
  const said = new Set(Object.values(data.puzzleHints).map(({ lines }) => lines.join(" / ")));
  const written = new Map(hintRows.map((cells) => [cells.slice(1).join(" / "), isPlanned(cells)]));
  return [
    ...compare("奖励", new Map([...rewards].map(([id, text]) => [id, parts(text)])), given, plannedRewards),
    ...compare("存档点", checkpoints, byId(data.checkpoints, (c) => c.name), plannedCheckpoints),
    ...[...said].filter((lines) => !written.has(lines)).map((lines) => `谜题提示“${lines}”: 游戏有，设计没有`),
    ...[...written].filter(([lines, planned]) => said.has(lines) === planned).map(([lines]) => `谜题提示“${lines}”: 和“${NOT_YET}”不符`),
    ...checkRefusals(texts, data),
  ];
}

const STAT_NAMES = { maxHp: "生命上限" };
const describeModifiers = (modifiers) => Object.entries(modifiers).map(([stat, change]) => `${STAT_NAMES[stat] ?? stat} +${change}`).join("、") || "无";
const byName = (table, value) => new Map(Object.values(table).map((entry) => [entry.name, value(entry)]));

/** Weapons with their skill, equipment, levels and the shop: names, effects and prices. */
export function checkBuild({ build }, data) {
  const weapons = new Map(tableRows(build, "2. 武器").map(([name, trait]) => [name, trait.match(/带“(.+?)”/)?.[1] ?? "无技能"]));
  const costs = byName(data.skills, (skill) => `${skill.staminaCost} 点`);
  const tree = tableRows(build, "12.3 小型技能树");
  // The weapon's skill is described in its own section, the learned ones in the table.
  const written = new Map([...[...build.matchAll(/^- (.+?)：.*消耗 (\d+) 点气力/gm)].map(([, name, cost]) => [name, cost]), ...tree.filter(([, , kind]) => kind === "主动").map(([, name, , , cost]) => [name, cost])].map(([name, cost]) => [name, `${cost} 点`]));
  const paths = new Map(tree.map(([path, name], index) => [name, `${path} ${index}`]));
  const learnable = new Map(data.skillTree.flatMap((path) => path.entries.map((entry) => [data.skills[entry.id]?.name ?? entry.name, path.name])).map(([name, path], index) => [name, `${path} ${index}`]));
  const levels = new Map(tableRows(build, "12.2 等级和技能点").map(([level, exp, hp, points]) => [level, `${exp} ${hp} ${points}`]));
  const slots = { body: "身体", charm: "饰品" };
  const goods = (id) => (data.items[id] ?? data.weapons[id] ?? data.equipment[id]).name;
  const prices = (list) => new Map(Object.entries(list).map(([id, price]) => [goods(id), String(price)]));
  const shopRows = tableRows(build, "8. 货币与商店");
  const column = (index) => new Map(shopRows.filter((cells) => cells[index]).map((cells) => [cells[index], cells[index + 1]]));
  const [shop] = Object.values(data.shops);
  return [
    ...compare("武器", weapons, byName(data.weapons, (weapon) => data.skills[weapon.skillId]?.name ?? "无技能")),
    ...compare("技能气力", written, costs),
    ...compare("技能树", paths, learnable),
    ...compare("等级和技能点", levels, new Map(data.levels.map((l) => [String(l.level), `${l.exp} ${l.modifiers.maxHp ? `+${l.modifiers.maxHp}` : "—"} ${l.level - 1}`]))),
    ...compare("装备", new Map(tableRows(build, "3. 装备").map(([name, slot, effect]) => [name, `${slot} ${effect}`])), byName(data.equipment, (e) => `${slots[e.slot]} ${describeModifiers(e.modifiers)}`)),
    ...compare("等级", new Map(tableRows(build, "4. 经验与等级").map(([level, exp, bonus]) => [level, `${exp} ${bonus}`])), new Map(Object.values(data.levels).map((l) => [String(l.level), `${l.exp} ${describeModifiers(l.modifiers)}`]))),
    ...compare("出售", column(0), prices(shop.stock)),
    ...compare("收购", column(2), prices(shop.buys)),
  ];
}

const COVERAGE = "production/03-progress-records/design-code-coverage-v0.1.md";

/** Every design file and code file needs a row in the coverage table, and every row an existing file. */
export function checkCoverage(table = readFileSync(new URL(`../../${COVERAGE}`, import.meta.url), "utf8")) {
  const root = new URL("../../", import.meta.url);
  const list = (folder) => readdirSync(new URL(folder, root), { recursive: true }).map((name) => `${folder}/${name.replaceAll("\\", "/")}`);
  const files = [
    ...list("design").filter((file) => file.endsWith(".md") && !/^design\/99-history\//.test(file)),
    ...list("game").filter((file) => /\.(js|html|css)$/.test(file)),
  ];
  const rows = new Set([...table.matchAll(/^\| \[.+?\]\(\.\.\/\.\.\/(.+?)\)/gm)].map(([, file]) => file));
  return [
    ...files.filter((file) => !rows.has(file)).map((file) => `${file}: 对照表里没有这一行`),
    ...[...rows].filter((file) => !files.includes(file)).map((file) => `${file}: 对照表里有，文件不存在`),
  ];
}
