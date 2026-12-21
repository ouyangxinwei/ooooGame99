import test from "node:test";
import assert from "node:assert/strict";
import { startGame } from "../../game/main.js";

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
  const result = await startGame(win, async () => ({
    bootstrap(value) { receivedWindow = value; },
  }));

  assert.deepEqual(result, { status: "started" });
  assert.equal(receivedWindow, win);
  assert.equal(root.children.length, 0);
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
  retry.listeners.click();
  assert.equal(win.location.reloadCalls, 1);
});

test("a missing bootstrap export is handled as a startup failure", async () => {
  const { win, root } = createWindow();
  const result = await startGame(win, async () => ({}));

  assert.deepEqual(result, { status: "failed" });
  assert.equal(root.children.length, 1);
  assert.equal(root.children[0].attributes.role, "alert");
});
