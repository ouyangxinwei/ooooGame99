import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { validateGameData } from "../../game/rules/data-check.js";
import { inspectAssets, readFormat } from "../../scripts/check-assets.js";
import { listPlannedScenes } from "../../scripts/make-previews.js";
import { loadGameData, withChanges } from "../fixtures/game-data.js";
import { newController } from "../fixtures/playthrough.js";

const GAME = new URL("../../game/", import.meta.url);
const CATALOG = new URL("../../production/05-assets-and-tools/art-asset-catalog-v0.1.md", import.meta.url);
const PREVIEW = new URL("../../production/05-assets-and-tools/preview/", import.meta.url);
const assets = Object.values(loadGameData().assets);

function problemsOf(d) {
  try {
    validateGameData(d);
    return [];
  } catch (error) {
    return error.context.problems;
  }
}

test("every listed picture exists in exactly the listed size", () => {
  for (const asset of assets) {
    // A planned picture may be missing, and of any size: only the preview shows it.
    if (asset.quality === "planned") continue;
    assert.deepEqual(readFormat(readFileSync(new URL(asset.file, GAME))).size, [asset.width, asset.height], asset.id);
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
    // Until it is in the game, its text beside the file is enough.
    if (asset.quality === "planned") continue;
    const section = sections.get(asset.id);
    assert.ok(section, `${asset.id} has no section`);
    for (const part of [asset.file, "**提示词", "**来源", "**许可"]) assert.ok(section.includes(part), `${asset.id}: ${part}`);
  }
});

test("every sound still to be made has its prompt beside it, with the name of its file, and a line in the list", () => {
  const list = readFileSync(new URL("asset/README.md", GAME), "utf8");
  const files = Object.values(loadGameData().sounds).map(({ recording }) => recording.file);
  assert.equal(new Set(files).size, files.length);
  for (const file of files) {
    const prompt = file.replace(/\.\w+$/, ".md");
    const text = readFileSync(new URL(prompt, GAME), "utf8");
    assert.ok(text.includes(`game/${file}`) && text.includes("```text"), prompt);
    assert.ok(list.includes(`${prompt.slice("asset/".length)})`), `${file} in the list`);
  }
});

test("every place without a picture has a planned one, with a layout, a save that starts there and a line in the list", () => {
  const data = loadGameData();
  const list = readFileSync(new URL("asset/README.md", GAME), "utf8");
  const scenes = listPlannedScenes(data);
  assert.deepEqual(Object.values(data.areas).filter(({ backdrop }) => backdrop === undefined), []);
  assert.deepEqual(scenes.length, assets.filter(({ quality }) => quality === "planned").length);
  for (const { areaId, name } of scenes) {
    const { file } = data.assets[data.areas[areaId].backdrop];
    assert.ok(file.startsWith(`asset/backgrounds/${name}-`), file);
    assert.ok(list.includes(file.split("/").at(-1)), `${file} in the list`);
    assert.deepEqual(readFormat(readFileSync(new URL(`${name}-layout.png`, PREVIEW))).size, [1920, 1080], name);
    const controller = newController();
    controller.importSave(readFileSync(new URL(`${name}-save.json`, PREVIEW), "utf8"));
    assert.equal(controller.getSnapshot().state.progress.areaId, areaId, name);
    const prompt = new URL(file.replace(/\.\w+$/, ".md"), GAME);
    if (existsSync(prompt)) assert.ok(readFileSync(prompt, "utf8").includes(`game/${file}`), name);
  }
});

test("the check of the files tells what is there, what is missing and what is wrong", () => {
  const folder = mkdtempSync(join(tmpdir(), "assets-"));
  const scene = (id, more) => ({ id, type: "scene", file: `asset/backgrounds/${id}.png`, width: 1920, height: 1080, quality: "planned", ...more });
  const sound = (id) => ({ id, recording: { file: `asset/audio/effects/${id}.mp3`, volume: 1 } });
  const picture = (width, height) => {
    const bytes = Buffer.alloc(40);
    bytes.write("\x89PNG\r\n\x1a\n", "latin1");
    bytes.writeUInt32BE(width, 16);
    bytes.writeUInt32BE(height, 20);
    return bytes;
  };
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc2, 0, 11, 8, 0x03, 0xad, 0x06, 0x88, 1, 0, 0, 0, 0]);
  const mp3 = Buffer.concat([Buffer.from([0xff, 0xfb, 0x90, 0x00]), Buffer.alloc(40)]);
  const put = (file, bytes) => {
    mkdirSync(join(folder, "asset", file, ".."), { recursive: true });
    writeFileSync(join(folder, "asset", file), bytes);
  };
  try {
    put("backgrounds/good.png", picture(1920, 1080));
    put("backgrounds/jpeg.png", jpg);
    put("backgrounds/square.png", picture(1024, 1024));
    put("backgrounds/tiny.png", picture(640, 360));
    put("backgrounds/used.png", picture(100, 100));
    put("backgrounds/Two Words.PNG", picture(1920, 1080));
    put("backgrounds/good.md", Buffer.from("text"));
    put("audio/effects/hit.mp3", mp3);
    put("audio/effects/wave.mp3", Buffer.concat([Buffer.from("RIFF0000WAVE"), Buffer.alloc(400 * 1024)]));
    put("audio/effects/broken.mp3", Buffer.from("<html>not found</html>"));
    put("step.mp3", mp3);
    put("other.wav", mp3);
    const data = {
      assets: Object.fromEntries([scene("good"), scene("jpeg"), scene("square"), scene("tiny"), scene("two-words"), scene("used", { quality: "placeholder" }), scene("lost", { quality: "final" })].map((entry) => [entry.id, entry])),
      sounds: Object.fromEntries([sound("hit"), sound("wave"), sound("broken"), sound("step"), { id: "tones" }].map((entry) => [entry.id, entry])),
    };
    const { ready, missing, problems, notes } = inspectAssets({ data, folder: pathToFileURL(`${folder}/`) });
    assert.deepEqual(ready.map((file) => file.split("/").at(-1)), ["good.png", "jpeg.png", "square.png", "tiny.png", "hit.mp3", "wave.mp3", "broken.mp3"]);
    assert.deepEqual(missing, ["asset/backgrounds/two-words.png", "asset/audio/effects/step.mp3"]);
    const said = (lines, ...parts) => assert.ok(lines.some((line) => parts.every((part) => line.includes(part))), `${parts} in ${JSON.stringify(lines)}`);
    said(problems, "square.png", "不是 16:9");
    said(problems, "tiny.png", "太小");
    said(problems, "used.png", "100×100");
    said(problems, "lost.png", "不见了");
    said(problems, "broken.mp3", "打不开");
    said(problems, "Two Words.PNG", "应该是 asset/backgrounds/two-words.png");
    said(problems, "asset/step.mp3", "应该是 asset/audio/effects/step.mp3");
    said(problems, "other.wav", "没有登记");
    assert.equal(problems.length, 8);
    said(notes, "jpeg.png", "JPG");
    said(notes, "jpeg.png", "1672×941");
    said(notes, "wave.mp3", "WAV");
    said(notes, "wave.mp3", "400 KB");
    assert.equal(notes.length, 4);
  } finally {
    rmSync(folder, { recursive: true });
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
