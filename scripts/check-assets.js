// Tells which pictures and sounds are there, which are still to be made, and what is wrong with a file: npm run assets
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { buildGameData } from "../game/app/game-data.js";

const GAME = new URL("../game/", import.meta.url);
const EXTENSIONS = { png: ["png"], webp: ["webp"], jpg: ["jpg", "jpeg"], gif: ["gif"], mp3: ["mp3"], wav: ["wav"], ogg: ["ogg"], m4a: ["m4a", "mp4"] };
const PICTURES = new Set(["png", "webp", "jpg", "gif"]);
const SCENE_RATIO = 16 / 9;
/** A little off is not seen; more would squeeze the picture. */
const RATIO_TOLERANCE = 0.01;
const SMALLEST_SCENE = 960;
const WANTED_SCENE = 1920;
/** Effects are a few seconds at most. */
const LARGE_SOUND_KB = 300;

/** What a file really is, whatever its name says. @returns {{ format: string|null, size?: number[] }} */
export function readFormat(bytes) {
  const text = (from, to) => bytes.toString("latin1", from, to);
  if (bytes.length < 12) return { format: null };
  if (text(1, 4) === "PNG" && bytes.length >= 24) return { format: "png", size: [bytes.readUInt32BE(16), bytes.readUInt32BE(20)] };
  if (text(0, 4) === "RIFF" && text(8, 12) === "WAVE") return { format: "wav" };
  if (text(0, 4) === "RIFF" && text(8, 12) === "WEBP" && bytes.length >= 30) return { format: "webp", size: readWebpSize(bytes) };
  if (text(0, 3) === "GIF") return { format: "gif", size: [bytes.readUInt16LE(6), bytes.readUInt16LE(8)] };
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return { format: "jpg", size: readJpgSize(bytes) };
  if (text(0, 4) === "OggS") return { format: "ogg" };
  if (text(4, 8) === "ftyp") return { format: "m4a" };
  // An MP3 starts with its tags or straight with a frame of layer 3.
  if (text(0, 3) === "ID3" || (bytes[0] === 0xff && (bytes[1] & 0xe6) === 0xe2)) return { format: "mp3" };
  return { format: null };
}

function readWebpSize(bytes) {
  const kind = bytes.toString("latin1", 12, 16);
  if (kind === "VP8X") return [bytes.readUIntLE(24, 3) + 1, bytes.readUIntLE(27, 3) + 1];
  if (kind === "VP8L") {
    const bits = bytes.readUInt32LE(21);
    return [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
  }
  return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
}

function readJpgSize(bytes) {
  let at = 2;
  while (at + 9 < bytes.length && bytes[at] === 0xff) {
    const marker = bytes[at + 1];
    // The frame header; the other markers of this range are tables.
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return [bytes.readUInt16BE(at + 7), bytes.readUInt16BE(at + 5)];
    at += 2 + bytes.readUInt16BE(at + 2);
  }
  return undefined;
}

/**
 * @param {{ data?: object, folder?: URL }} [options] folder: the game's, with its asset/ inside.
 * @returns {{ ready: string[], missing: string[], problems: string[], notes: string[] }} ready and missing are files
 *   still to be made or accepted; problems must be put right, notes may wait until the file is accepted.
 */
export function inspectAssets({ data = buildGameData(), folder = GAME } = {}) {
  const wanted = [
    ...Object.values(data.assets).map((asset) => ({ ...asset, planned: asset.quality === "planned" })),
    ...Object.values(data.sounds).filter(({ recording }) => recording).map(({ recording }) => ({ file: recording.file, planned: true, type: "sound" })),
  ];
  const files = listFiles(new URL("asset/", folder));
  const result = { ready: [], missing: [], problems: [], notes: [] };
  for (const entry of wanted) {
    if (!files.includes(entry.file)) {
      if (entry.planned) result.missing.push(entry.file);
      else result.problems.push(`${entry.file}：游戏正在用的文件不见了`);
      continue;
    }
    if (entry.planned) result.ready.push(entry.file);
    inspectFile(entry, readFileSync(new URL(entry.file, folder)), result);
  }
  const names = wanted.map(({ file }) => file);
  const plain = (file) => file.toLowerCase().replace(/\.\w+$/, "").replace(/[\s_]+/g, "-");
  for (const file of files) {
    if (names.includes(file)) continue;
    const meant = names.find((name) => plain(name) === plain(file)) ?? names.find((name) => plain(name).split("/").at(-1) === plain(file).split("/").at(-1));
    result.problems.push(meant ? `${file}：名字或位置不对，应该是 ${meant}` : `${file}：没有登记，游戏不会用它。请对照 game/asset/README.md 的文件名`);
  }
  return result;
}

function inspectFile({ file, type, planned, width, height }, bytes, { problems, notes }) {
  const { format, size } = readFormat(bytes);
  const wantsPicture = type !== "sound";
  if (format === null || PICTURES.has(format) !== wantsPicture) {
    problems.push(`${file}：打不开，不是能用的${wantsPicture ? "图片" : "声音"}`);
    return;
  }
  const extension = file.split(".").at(-1);
  if (!EXTENSIONS[format].includes(extension)) notes.push(`${file}：其实是 ${format.toUpperCase()}。预览能用，定稿前要转成 ${extension.toUpperCase()}`);
  if (type === "sound") {
    const kb = Math.round(bytes.length / 1024);
    if (kb > LARGE_SOUND_KB) notes.push(`${file}：${kb} KB，可能太长，或者没有压缩`);
    return;
  }
  if (size === undefined) return;
  const [w, h] = size;
  if (!planned) {
    if (w !== width || h !== height) problems.push(`${file}：现在是 ${w}×${h}，登记的是 ${width}×${height}`);
    return;
  }
  if (type !== "scene") return;
  if (Math.abs(w / h - SCENE_RATIO) > RATIO_TOLERANCE * SCENE_RATIO) problems.push(`${file}：${w}×${h} 不是 16:9，画面会变形`);
  else if (w < SMALLEST_SCENE) problems.push(`${file}：${w}×${h} 太小，画面会模糊`);
  else if (w < WANTED_SCENE) notes.push(`${file}：${w}×${h}，能用；最好是 1920×1080`);
}

/** Every file under a folder except the texts, as the paths used in the data. */
function listFiles(folder) {
  if (!existsSync(folder)) return [];
  const root = decodeURIComponent(folder.pathname);
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.endsWith(".md") && !entry.name.startsWith("."))
    .map((entry) => `${entry.parentPath}/${entry.name}`.replaceAll("\\", "/"))
    .map((path) => `asset/${path.slice(path.indexOf(root.replace(/^\/(?=\w:)/, "")) + root.replace(/^\/(?=\w:)/, "").length).replace(/^\/+/, "")}`)
    .sort();
}

if (import.meta.main) {
  const { ready, missing, problems, notes } = inspectAssets();
  const list = (title, lines) => console.log(`${title}（${lines.length}）${lines.length > 0 ? `\n${lines.map((line) => `  ${line}`).join("\n")}` : ""}\n`);
  list("已经放好，可以预览", ready);
  list("还没有放", missing);
  list("要改正", problems);
  list("提醒", notes);
  console.log("只检查文件，不检查画得好不好、来源和许可。");
  process.exitCode = problems.length === 0 ? 0 : 1;
}
