// Checks the game's content without starting it (0150): npm run check
// With --write it also writes the table of numbers: npm run check -- --write
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { buildGameData } from "../game/app/game-data.js";
import { TRIALS } from "../game/data/trial.js";
import { createNumberTable, findProblems, findUnused } from "./content-report.js";

const GAME = new URL("../game/", import.meta.url);
const TABLE = new URL("../production/06-engineering/content-number-table.md", import.meta.url);

/** Whether a file is there under exactly this name: Windows ignores upper and lower case, the website does not. */
export function createFileFinder(folder) {
  const names = new Map();
  const list = (url) => {
    if (!names.has(url.href)) names.set(url.href, new Set(existsSync(url) ? readdirSync(url) : []));
    return names.get(url.href);
  };
  return (file) => {
    let at = folder;
    return file.split("/").every((part) => {
      const found = list(at).has(part);
      at = new URL(`${encodeURIComponent(part)}/`, at);
      return found;
    });
  };
}

/**
 * @param {{ load?: (options?: object) => object, hasFile?: (file: string) => boolean, tableFile?: URL, write?: boolean }} [options]
 * @returns {{ problems: string[], notes: string[] }} The table is only written when there is no problem.
 */
export function checkContent({ load = buildGameData, hasFile = createFileFinder(GAME), tableFile = TABLE, write = false } = {}) {
  let data;
  const problems = new Set();
  try {
    data = load();
    for (const problem of findProblems(data, hasFile)) problems.add(problem);
    for (const trial of Object.keys(TRIALS)) {
      for (const problem of findProblems(load({ trial }), hasFile)) if (!problems.has(problem)) problems.add(`?trial=${trial}: ${problem}`);
    }
  } catch (error) {
    // A duplicate id stops the assembly itself.
    problems.add(error.message);
  }
  if (problems.size > 0) return { problems: [...problems], notes: [] };
  const table = createNumberTable(data);
  if (write) writeFileSync(tableFile, table);
  else if (!existsSync(tableFile) || readFileSync(tableFile, "utf8").replaceAll("\r\n", "\n") !== table) problems.add("数值总表不是最新的，请运行：npm run check -- --write");
  return { problems: [...problems], notes: findUnused(data) };
}

if (import.meta.main) {
  const { problems, notes } = checkContent({ write: process.argv.includes("--write") });
  for (const problem of problems) console.error(`有问题：${problem}`);
  for (const note of notes) console.log(`提醒：${note}`);
  console.log(problems.length === 0 ? "内容检查通过。" : `共 ${problems.length} 个问题。`);
  process.exitCode = problems.length === 0 ? 0 : 1;
}
