import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { validateGameData } from "../../game/rules/data-check.js";
import { loadGameData, withChanges } from "../fixtures/game-data.js";

const GAME = new URL("../../game/", import.meta.url);
const CATALOG = new URL("../../production/05-assets-and-tools/art-asset-catalog-v0.1.md", import.meta.url);
const assets = Object.values(loadGameData().assets);

function problemsOf(d) {
  try {
    validateGameData(d);
    return [];
  } catch (error) {
    return error.context.problems;
  }
}

/** Pixel size from the header of a PNG or WebP file. */
function sizeOf(bytes) {
  if (bytes.toString("latin1", 1, 4) === "PNG") return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  assert.equal(bytes.toString("latin1", 8, 12), "WEBP");
  const kind = bytes.toString("latin1", 12, 16);
  if (kind === "VP8X") return [bytes.readUIntLE(24, 3) + 1, bytes.readUIntLE(27, 3) + 1];
  if (kind === "VP8L") {
    const bits = bytes.readUInt32LE(21);
    return [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
  }
  return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
}

test("every listed picture exists in exactly the listed size", () => {
  for (const asset of assets) {
    // A planned picture may be missing, and of any size: only the preview shows it.
    if (asset.quality === "planned") continue;
    assert.deepEqual(sizeOf(readFileSync(new URL(asset.file, GAME))), [asset.width, asset.height], asset.id);
  }
});

test("every picture file of the game is in the list", () => {
  const listed = new Set(assets.map((asset) => asset.file));
  const files = readdirSync(new URL("asset/", GAME), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(png|webp|jpe?g|gif)$/i.test(entry.name))
    .map((entry) => `${entry.parentPath}/${entry.name}`.replaceAll("\\", "/").replace(/^.*\/game\/asset\/+/, "asset/"));
  assert.deepEqual(files.filter((file) => !listed.has(file)), []);
});

test("every picture has a catalog section with its file, prompt, source and licence", () => {
  const sections = new Map(readFileSync(CATALOG, "utf8").split(/^### /m).slice(1).map((part) => [part.match(/^`([^`]+)`/)?.[1], part]));
  for (const asset of assets) {
    const section = sections.get(asset.id);
    assert.ok(section, `${asset.id} has no section`);
    for (const part of [asset.file, "**提示词", "**来源", "**许可"]) assert.ok(section.includes(part), `${asset.id}: ${part}`);
  }
});

test("whatever is still to be made has its prompt beside it, with the name of its file, and a line in the list", () => {
  const planned = [
    ...assets.filter(({ quality }) => quality === "planned").map(({ file }) => file),
    ...Object.values(loadGameData().sounds).filter(({ recording }) => recording).map(({ recording }) => recording.file),
  ];
  assert.ok(planned.length >= 2);
  const list = readFileSync(new URL("asset/README.md", GAME), "utf8");
  for (const file of planned) {
    const prompt = file.replace(/\.\w+$/, ".md");
    const text = readFileSync(new URL(prompt, GAME), "utf8");
    assert.ok(text.includes(`game/${file}`) && text.includes("```text"), prompt);
    assert.ok(list.includes(`${prompt.split("/").at(-1)})`), `${file} in the list`);
  }
});

test("data checks find bad entries and references", () => {
  const hero = (c) => c.assets["player.hero"];
  const cases = [
    [(c) => { hero(c).clips["idle.south"].frames = [[4, 0]]; }, "frame outside the sheet"],
    [(c) => { delete hero(c).clips["walk.south"].frameMs; }, "clip walk.south needs frameMs"],
    [(c) => { hero(c).clips.jump = { frames: [[0, 0]] }; }, "unknown clip jump"],
    [(c) => { delete hero(c).clips["idle.south"]; }, "has no idle clip"],
    [(c) => { hero(c).file = "../asset/hero.png"; }, "file must be a lower-case png or webp path"],
    [(c) => { hero(c).quality = "good"; }, "unknown quality good"],
    [(c) => { c.assets["scene.village"].width = 900; }, "a scene must be 16:9"],
    [(c) => { c.config.playerSprite = "player.nobody"; }, "sprite picture player.nobody is missing"],
    [(c) => { c.enemyTypes["CH01-ENEMY-MELEE"].sprite = undefined; }, "sprite picture undefined is missing"],
    [(c) => { c.areas["CH01-A02"].backdrop = "npc.eve"; }, "scene picture npc.eve is missing"],
    [(c) => { delete c.assets["prop.forest-barrier"].clips.open; }, "has no open clip"],
    [(c) => { delete c.assets["prop.forest-barrier"].openingMs; }, "openingMs must be positive"],
  ];
  for (const [mutate, expected] of cases) {
    const problems = problemsOf(withChanges(mutate));
    assert.ok(problems.some((p) => p.includes(expected)), `expected "${expected}" in ${JSON.stringify(problems)}`);
  }
});
