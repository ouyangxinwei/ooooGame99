// A tiny stand-in for the browser's elements, enough for ui/ modules: text, children, classes, attributes, events.
export function createFakeDocument() {
  const doc = { activeElement: null };
  doc.createElement = (tag) => createElement(doc, tag);
  return doc;
}

function createElement(doc, tag) {
  const listeners = new Map();
  const classes = new Set();
  const element = {
    ownerDocument: doc, tagName: tag.toUpperCase(), children: [], style: {}, hidden: false, disabled: false, attributes: {}, dataset: {},
    offsetWidth: 100, offsetHeight: 100, own: "",
    get textContent() { return element.own + element.children.map((child) => child.textContent ?? child).join(""); },
    set textContent(value) { element.own = String(value); element.children = []; },
    get className() { return [...classes].join(" "); },
    set className(value) { classes.clear(); for (const name of value.split(" ").filter(Boolean)) classes.add(name); },
    classList: {
      add: (name) => classes.add(name), remove: (name) => classes.delete(name), contains: (name) => classes.has(name),
      toggle: (name, on = !classes.has(name)) => { if (on) classes.add(name); else classes.delete(name); return on; },
    },
    querySelectorAll: (tag) => allElements(element).slice(1).filter((node) => node.tagName === tag.toUpperCase()),
    append: (...nodes) => { element.children.push(...nodes); },
    replaceChildren: (...nodes) => { element.own = ""; element.children = nodes; },
    setAttribute: (name, value) => { element.attributes[name] = value; },
    getAttribute: (name) => element.attributes[name] ?? null,
    addEventListener: (type, run) => listeners.set(type, [...(listeners.get(type) ?? []), run]),
    dispatch: (type, event = {}) => { for (const run of listeners.get(type) ?? []) run({ type, target: element, preventDefault() {}, stopPropagation() {}, ...event }); },
    focus: () => { doc.activeElement = element; },
    blur: () => { if (doc.activeElement === element) doc.activeElement = null; },
    click: () => { if (!element.disabled) element.dispatch("click", { detail: 0 }); },
  };
  return element;
}

/** Every element below host, host included. */
export function allElements(host) {
  return [host, ...host.children.filter((child) => child.tagName).flatMap(allElements)];
}

export function findButton(host, text) {
  return allElements(host).find((element) => element.tagName === "BUTTON" && element.textContent.includes(text)) ?? null;
}
