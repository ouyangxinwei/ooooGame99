/**
 * @module ui/panel-elements
 * Responsibility: the small pieces the bag and the shop windows are built from.
 * Owns state: none.
 * Public API: createPanelElements(host) -> { element(tag, className, content?), button(label, onClick, place?), header(title, closeLabel, onClose),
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

  /** @param {string} [place] Which button this is, however the others around it change. */
  function button(label, onClick, place) {
    const node = element("button", "", label);
    node.type = "button";
    if (place) node.setAttribute("data-place", place);
    node.addEventListener("click", onClick);
    return node;
  }

  function header(title, closeLabel, onClose) {
    const node = element("div", "bag-head");
    node.append(element("strong", "", title), button(closeLabel, onClose));
    return node;
  }

  /**
   * Show other content; the same button keeps the focus, for keyboard users: the one with the same place, else the
   * same number. Where its place is gone the focus goes to the place "home", never to a button that does something else.
   */
  function replace(nodes) {
    const focused = [...host.querySelectorAll("button")].indexOf(doc.activeElement);
    const place = focused < 0 ? null : doc.activeElement.getAttribute("data-place");
    host.replaceChildren(...nodes);
    if (focused < 0) return;
    const buttons = [...host.querySelectorAll("button")];
    const at = (name) => buttons.find((button) => !button.disabled && button.getAttribute("data-place") === name);
    // A button that has just reached its limit cannot hold the focus: its neighbour takes it.
    const near = () => buttons[[focused, focused + 1, focused - 1].find((index) => buttons[index] && !buttons[index].disabled)];
    (place ? at(place) ?? at("home") : near())?.focus();
  }

  return Object.freeze({ element, button, header, replace });
}
