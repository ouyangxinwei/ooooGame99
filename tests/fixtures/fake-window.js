// A stand-in for the browser window, enough to run the whole page of app/bootstrap in Node.
import { createFakeDocument } from "./fake-dom.js";
import { createFakeStorage } from "./game-data.js";

/** Everything a canvas context is asked for; what is drawn is not looked at here. */
function createContext() {
  return new Proxy({}, { get: (target, key) => target[key] ?? (() => ({ addColorStop() {} })), set: (target, key, value) => { target[key] = value; return true; } });
}

export function createFakeWindow({ storage = createFakeStorage(), search = "" } = {}) {
  const document = createFakeDocument();
  const createElement = document.createElement;
  document.createElement = (tag) => Object.assign(createElement(tag), tag === "canvas" ? { getContext: createContext } : {});
  document.addEventListener = () => {};
  document.baseURI = "http://localhost/game/";
  const root = document.createElement("main");
  document.getElementById = () => root;
  document.body = document.createElement("body");
  const listeners = new Map();
  let frames = [];
  let time = 0;
  const win = {
    document, root, localStorage: storage, devicePixelRatio: 1, pads: [], reloads: 0,
    location: { search, reload: () => { win.reloads += 1; } },
    navigator: { getGamepads: () => win.pads },
    console: { info() {}, warn() {}, error() {}, debug() {} },
    ResizeObserver: class { observe() {} },
    fetch: async () => ({ ok: false, status: 404 }),
    setTimeout: () => 0,
    requestAnimationFrame: (run) => { frames.push(run); },
    addEventListener: (type, run) => listeners.set(type, [...(listeners.get(type) ?? []), run]),
    key: (code) => { for (const run of listeners.get("keydown") ?? []) run({ code, target: document.activeElement, preventDefault() {} }); },
    keyUp: (code) => { for (const run of listeners.get("keyup") ?? []) run({ code }); },
    emit: (type, event) => { for (const run of listeners.get(type) ?? []) run(event); },
    /** Run frames of 1/60 s. */
    frame(count = 1) {
      for (let i = 0; i < count; i += 1) {
        const due = frames;
        frames = [];
        time += 1000 / 60;
        for (const run of due) run(time);
      }
    },
  };
  return win;
}
