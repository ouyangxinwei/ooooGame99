// Checks that every link between the documents leads to a file that is there: npm run links (also part of npm test).
import { readFileSync, readdirSync } from "node:fs";
import { posix } from "node:path";
import { pathToFileURL } from "node:url";
import { createFileFinder } from "./check-content.js";

const ROOT = new URL("../", import.meta.url);
const SKIPPED = new Set([".git", ".claude", "node_modules"]);

function listDocuments(folder, path = "") {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    if (SKIPPED.has(entry.name)) return [];
    if (entry.isDirectory()) return listDocuments(new URL(`${encodeURIComponent(entry.name)}/`, folder), `${path}${entry.name}/`);
    return entry.name.endsWith(".md") ? [`${path}${entry.name}`] : [];
  });
}

/**
 * Upper and lower case count, as on GitHub. The part after # is not checked, nor are links to websites.
 * @param {URL} [root] The folder to look through, ending in a slash.
 * @returns {{ count: number, broken: string[] }}
 */
export function checkLinks(root = ROOT) {
  const exists = createFileFinder(root);
  const broken = [];
  let count = 0;
  for (const document of listDocuments(root)) {
    for (const [, link] of readFileSync(new URL(document.split("/").map(encodeURIComponent).join("/"), root), "utf8").matchAll(/\]\(<?([^)\s>]+)>?\)/g)) {
      if (/^([a-z]+:|#)/i.test(link)) continue;
      count += 1;
      const target = posix.join(posix.dirname(document), decodeURI(link.split("#")[0])).replace(/\/$/, "");
      if (target !== "." && !exists(target)) broken.push(`${document}: ${link}`);
    }
  }
  return { count, broken };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { count, broken } = checkLinks();
  for (const link of broken) console.error(`链接断了：${link}`);
  console.log(broken.length > 0 ? `${broken.length} 个链接断了。` : `${count} 个链接都有效。`);
  if (broken.length > 0) process.exitCode = 1;
}
