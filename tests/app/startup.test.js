import test from "node:test";
import assert from "node:assert/strict";
import { reloadFresh, startGame } from "../../game/main.js";

function createNode(tagName) {
  return {
    tagName,
    children: [],
    attributes: {},
    listeners: {},
    className: "",
    textContent: "",
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = nodes; },
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(name, callback) { this.listeners[name] = callback; },
  };
}

function createWindow() {
  const root = createNode("main");
  const created = [];
  const win = {
    document: {
      body: createNode("body"),
      getElementById: (id) => id === "game-root" ? root : null,
      createElement(tagName) {
        const node = createNode(tagName);
        created.push(node);
        return node;
      },
    },
    location: { reloadCalls: 0, reload() { this.reloadCalls += 1; } },
    console: { error() {} },
  };
  return { win, root, created };
}

test("startup dynamically loads and starts the application", async () => {
  const { win, root } = createWindow();
  let receivedWindow = null;
  let reload = null;
  const result = await startGame(win, async () => ({
    bootstrap(value, options) { receivedWindow = value; reload = options.reload; },
  }));

  assert.deepEqual(result, { status: "started" });
  assert.equal(receivedWindow, win);
  assert.equal(root.children.length, 0);
  const asked = withFiles(win, ["https://x.test/a.js"]);
  reload();
  await settle();
  assert.equal(asked.length, 1, "the application is handed the reload with fresh files");
  assert.equal(win.location.reloadCalls, 1);
});

test("a module load or link failure is caught and shown with a reload action", async () => {
  const { win, root, created } = createWindow();
  const failure = new SyntaxError("Unexpected token in cached module");
  const result = await startGame(win, async () => { throw failure; });

  assert.deepEqual(result, { status: "failed" });
  assert.equal(root.children.length, 1);
  const panel = root.children[0];
  assert.equal(panel.attributes.role, "alert");
  assert.match(panel.className, /startup-error/);
  assert.match(panel.children[0].textContent, /无法启动/);
  assert.match(panel.children[2].textContent, /Unexpected token/);
  const retry = created.find((node) => node.tagName === "button");
  assert.ok(retry);
  const asked = withFiles(win, ["https://x.test/game/main.js"]);
  retry.listeners.click();
  assert.equal(retry.disabled, true, "nothing to press twice");
  await settle();
  assert.deepEqual(asked, [["https://x.test/game/main.js", "reload"]]);
  assert.equal(win.location.reloadCalls, 1);
});

/** Lets the window have loaded these files; the result lists what is fetched again. */
function withFiles(win, files, answer = async () => ({ arrayBuffer: async () => new ArrayBuffer(0) })) {
  const asked = [];
  win.location.origin = "https://x.test";
  win.performance = { getEntriesByType: () => files.map((name) => ({ name })) };
  win.timers = [];
  win.setTimeout = (run, ms) => win.timers.push({ run, ms });
  win.fetch = (file, { cache }) => { asked.push([file, cache]); return answer(file); };
  return asked;
}
const settle = () => new Promise((resolve) => { setImmediate(resolve); });

test("a fresh reload fetches every program and style file once past the cache, and nothing else", async () => {
  const { win } = createWindow();
  const own = "https://x.test/game/";
  const asked = withFiles(win, [`${own}a.js`, `${own}a.js`, `${own}style.css?v=1`, `${own}picture.png`, "https://other.test/b.js"]);
  let read = 0;
  const real = win.fetch;
  win.fetch = async (...args) => { await real(...args); return { arrayBuffer: async () => { read += 1; assert.equal(win.location.reloadCalls, 0, "reloads only after the files"); } }; };
  await reloadFresh(win);
  assert.deepEqual(asked, [[`${own}a.js`, "reload"], [`${own}style.css?v=1`, "reload"]]);
  assert.equal(read, 2, "a copy is only kept once it was read to its end");
  assert.equal(win.location.reloadCalls, 1);
});

test("the page is loaded again also when files are missing, the server is silent or the browser lists nothing", async () => {
  const missing = createWindow().win;
  withFiles(missing, ["https://x.test/a.js"], async () => { throw new TypeError("offline"); });
  await reloadFresh(missing);
  assert.equal(missing.location.reloadCalls, 1);

  const silent = createWindow().win;
  withFiles(silent, ["https://x.test/a.js"], () => new Promise(() => {}));
  const waiting = reloadFresh(silent);
  await settle();
  assert.equal(silent.location.reloadCalls, 0);
  silent.timers[0].run();
  await waiting;
  assert.equal(silent.location.reloadCalls, 1);

  const bare = createWindow().win;
  await reloadFresh(bare);
  assert.equal(bare.location.reloadCalls, 1);
});

test("a missing bootstrap export is handled as a startup failure", async () => {
  const { win, root } = createWindow();
  const result = await startGame(win, async () => ({}));

  assert.deepEqual(result, { status: "failed" });
  assert.equal(root.children.length, 1);
  assert.equal(root.children[0].attributes.role, "alert");
});
