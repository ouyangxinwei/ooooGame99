/**
 * @module ui/panel-elements
 * Responsibility: the small pieces the bag and the shop windows are built from.
 * Owns state: none.
 * Public API: createPanelElements(host) -> { element(tag, className, content?), button(label, onClick), header(title, closeLabel, onClose),
 *   replace(nodes) }
 * Depends on: none
 */

/** @param {HTMLElement} host The window. */
export function createPanelElements(host) {
  const doc = host.ownerDocument;

  function element(tag, className, content) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = content;
    return node;
  }

  function button(label, onClick) {
    const node = element("button", "", label);
    node.type = "button";
    node.addEventListener("click", onClick);
    return node;
  }

  function header(title, closeLabel, onClose) {
    const node = element("div", "bag-head");
    node.append(element("strong", "", title), button(closeLabel, onClose));
    return node;
  }

  /** Show other content; the button at the same place keeps the focus, for keyboard users. */
  function replace(nodes) {
    const focused = [...host.querySelectorAll("button")].indexOf(doc.activeElement);
    host.replaceChildren(...nodes);
    if (focused < 0) return;
    // A button that has just reached its limit cannot hold the focus: its neighbour takes it.
    const buttons = [...host.querySelectorAll("button")];
    const place = [focused, focused + 1, focused - 1].find((index) => buttons[index] && !buttons[index].disabled);
    buttons[place]?.focus();
  }

  return Object.freeze({ element, button, header, replace });
}
