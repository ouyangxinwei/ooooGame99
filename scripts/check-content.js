// Checks the game's content without starting it (0150): npm run check
// With --write it also writes the table of numbers: npm run check -- --write
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { buildGameData } from "../game/app/game-data.js";
import { createNumberTable, findProblems, findUnused } from "./content-report.js";

const GAME = new URL("../game/", import.meta.url);
const TABLE = new URL("../production/06-engineering/content-number-table.md", import.meta.url);

let data;
const problems = [];
try {
  data = buildGameData();
  problems.push(...findProblems(data, (file) => existsSync(new URL(file, GAME))));
} catch (error) {
  // A duplicate id stops the assembly itself.
  problems.push(error.message);
}

if (problems.length === 0) {
  const table = createNumberTable(data);
  if (process.argv.includes("--write")) writeFileSync(TABLE, table);
  else if (!existsSync(TABLE) || readFileSync(TABLE, "utf8").replaceAll("\r\n", "\n") !== table) problems.push("数值总表不是最新的，请运行：npm run check -- --write");
}

for (const problem of problems) console.error(`有问题：${problem}`);
for (const note of data ? findUnused(data) : []) console.log(`提醒：${note}`);
console.log(problems.length === 0 ? "内容检查通过。" : `共 ${problems.length} 个问题。`);
process.exitCode = problems.length === 0 ? 0 : 1;
