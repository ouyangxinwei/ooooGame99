// Makes what a new background picture needs, for every scene still to be made: npm run previews
//   <area>-layout.png  where everything stands, without what the game itself draws on top (water, gates, people)
//   <area>-save.json   a save that starts there
// Both are replaced each time: run it again after a place was changed. Needs Edge or Chrome for the pictures.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildGameData } from "../game/app/game-data.js";
import { makeSaves } from "./make-save.js";
import { createPreviewServer } from "./preview-art.js";

const FOLDER = fileURLToPath(new URL("../production/05-assets-and-tools/preview/", import.meta.url));
const TIMEOUT_MS = 40000;
const BROWSERS = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
];

/** Every scene still to be made: its area, the short name of its files and the first checkpoint there. */
export function listPlannedScenes(data = buildGameData()) {
  return Object.values(data.areas).filter(({ backdrop }) => data.assets[backdrop]?.quality === "planned").map((area) => ({
    areaId: area.id,
    name: area.id.toLowerCase(),
    checkpointId: Object.values(data.checkpoints).find(({ areaId }) => areaId === area.id).id,
  }));
}

/** Runs in the browser: draws each place as its picture must show it and sends it back. */
async function drawLayouts(areaIds) {
  const { buildGameData: build } = await import("/game/app/game-data.js");
  const { createCanvasRenderer } = await import("/game/render/canvas-renderer.js");
  const { isChanging } = await import("/game/render/picture-changes.js");
  const data = structuredClone(build());
  // Enemies, puzzle parts and people are drawn by the game on top of every picture.
  Object.assign(data, { puzzles: {}, interactables: {}, encounters: {} });
  for (const areaId of areaIds) {
    const area = data.areas[areaId];
    area.markers = [];
    delete area.formPools;
    area.decor = area.decor.filter((item) => item.kind !== "label" && !isChanging(item)).map((item) => ({ ...item, label: "" }));
    area.obstacles = area.obstacles.filter((item) => !isChanging(item)).map((item) => ({ ...item, label: "" }));
    const canvas = document.createElement("canvas");
    const renderer = createCanvasRenderer(canvas, data);
    renderer.resize(area.width, area.height, 2);
    renderer.draw({
      state: {
        progress: { areaId, quests: {} }, flags: {}, events: {}, puzzles: {},
        player: { x: -500, y: -500, facing: "south", moving: false, items: {}, build: data.config.startBuild },
        autopilot: { planId: null, stepIndex: 0, waypointIndex: 0, phase: "completed" }, world: { encounter: null },
      },
      showSymbols: false,
    });
    const body = await new Promise((done) => { canvas.toBlob(done, "image/png"); });
    await fetch(`/layout/${areaId}`, { method: "POST", body });
  }
}

async function makeLayouts(areaIds, save) {
  const browser = BROWSERS.find((file) => existsSync(file));
  if (!browser) throw new Error("没有找到 Edge 或 Chrome，不能画参考图");
  const files = createPreviewServer();
  const waiting = new Set(areaIds);
  let finish;
  let failure = null;
  const finished = new Promise((done) => { finish = done; });
  const server = createServer(async (request, response) => {
    const areaId = request.url.match(/^\/layout\/(.+)$/)?.[1];
    if (request.url === "/") return response.writeHead(200, { "content-type": "text/html" }).end(`<!doctype html><script type="module">(${drawLayouts})(${JSON.stringify(areaIds)}).catch((error) => fetch("/failed", { method: "POST", body: String(error.stack) }))</script>`);
    if (request.url !== "/failed" && !waiting.has(areaId)) return files.emit("request", request, response);
    const parts = [];
    for await (const part of request) parts.push(part);
    response.end();
    if (areaId) save(areaId, Buffer.concat(parts));
    else failure = Buffer.concat(parts).toString();
    waiting.delete(areaId);
    if (waiting.size === 0 || failure) finish();
    return undefined;
  });
  await new Promise((ready) => { server.listen(0, "localhost", ready); });
  const profile = mkdtempSync(join(tmpdir(), "layouts-"));
  const running = spawn(browser, ["--headless", "--disable-gpu", "--no-first-run", `--user-data-dir=${profile}`, "--remote-debugging-port=0", `http://localhost:${server.address().port}/`], { stdio: "ignore" });
  const closed = new Promise((done) => { running.once("exit", done); running.once("error", done); });
  const timer = setTimeout(finish, TIMEOUT_MS);
  await finished;
  clearTimeout(timer);
  running.kill();
  await closed;
  server.closeAllConnections();
  server.close();
  rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  if (waiting.size > 0) throw new Error(`没有画出来：${[...waiting].join("、")}\n${failure ?? "浏览器没有回答"}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    const scenes = listPlannedScenes();
    mkdirSync(FOLDER, { recursive: true });
    const saves = makeSaves(scenes.map(({ checkpointId }) => checkpointId));
    for (const { name, checkpointId } of scenes) writeFileSync(join(FOLDER, `${name}-save.json`), saves.get(checkpointId));
    await makeLayouts(scenes.map(({ areaId }) => areaId), (areaId, bytes) => writeFileSync(join(FOLDER, `${areaId.toLowerCase()}-layout.png`), bytes));
    console.log(`${scenes.length} 个场景的参考图和存档都做好了：production/05-assets-and-tools/preview/`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
