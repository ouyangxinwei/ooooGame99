// Shows the game with the pictures and sounds that are still being made: npm run preview
// Serves this folder to this computer only, and never from a cache, so a replaced file is there after a reload.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const PORT = 8770;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".mp3": "audio/mpeg" };

export function createPreviewServer(root = ROOT) {
  return createServer(async (request, response) => {
    const send = (status, body = "", type = "text/plain") => response.writeHead(status, { "content-type": type, "cache-control": "no-store" }).end(body);
    try {
      const { pathname } = new URL(request.url, "http://localhost");
      const file = normalize(join(root, decodeURIComponent(pathname.endsWith("/") ? `${pathname}index.html` : pathname)));
      const parts = file.slice(root.length).split(sep);
      // Only what the game needs; nothing hidden, such as .git.
      if (!file.startsWith(root) || parts[0] !== "game" || parts.some((part) => part.startsWith("."))) return send(404);
      return send(200, await readFile(file), TYPES[extname(file).toLowerCase()] ?? "application/octet-stream");
    } catch {
      return send(404);
    }
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const server = createPreviewServer();
  server.on("error", (error) => {
    console.error(error.code === "EADDRINUSE" ? `预览已经在运行，直接打开 http://localhost:${PORT}/game/?art=1` : error.message);
    process.exitCode = 1;
  });
  server.listen(PORT, "localhost", () => console.log(`在浏览器里打开：http://localhost:${PORT}/game/?art=1\n看完后按 Ctrl+C 停止。`));
}
