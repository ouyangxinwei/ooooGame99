/**
 * @module ui/touch-controls
 * Responsibility: the on-screen stick (left) and buttons (right) of a manual run on a touch screen (0125),
 *   and advancing the dialogue by tapping its box. Only shapes and pointer handling; input/touch makes the
 *   intents, rules decide what they do.
 * Owns state: which pointer holds the stick and what the action button does now (interface state only).
 * Public API: createTouchControls(host, storyHost, touch, data) -> { update(snapshot, visible) }
 * Depends on: core/control-mode, core/logger, core/run-status, input/touch, rules/perception, rules/queries
 */
import { CONTROL_MODE } from "../core/control-mode.js";
import { createLogger } from "../core/logger.js";
import { RUN_STATUS } from "../core/run-status.js";
import { TOUCH_ACTION } from "../input/touch.js";
import { canPerceive } from "../rules/perception.js";
import { getActiveDialogue, getEncounterView, getFightActions, getInteractionPrompt } from "../rules/queries.js";

const log = createLogger("ui/touch-controls");

/**
 * @param {HTMLElement} host Layer over the stage.
 * @param {HTMLElement} storyHost The dialogue box.
 * @param {object} touch input/touch.
 * @param {object} data Frozen game data.
 */
export function createTouchControls(host, storyHost, touch, data) {
  const doc = host.ownerDocument;
  const text = data.text.hints;
  const make = (tag, className, parent) => {
    const element = doc.createElement(tag);
    element.className = className;
    parent.append(element);
    return element;
  };
  // The whole left side takes the thumb; the stick appears under it and rests in the corner otherwise.
  const zone = make("div", "touch-zone", host);
  const stick = make("div", "touch-stick", zone);
  const knob = make("div", "touch-knob", stick);
  const makeButton = (className) => {
    const button = make("button", `touch-button ${className}`, host);
    button.type = "button";
    return button;
  };
  const attackButton = makeButton("touch-attack");
  attackButton.textContent = text.attackButton;
  // Shown only in a fight, when the player has a skill, a learned one or a usable item (0137, 0141, 0152).
  const skillButton = makeButton("touch-skill");
  const carriedButton = makeButton("touch-carried");
  const itemButton = makeButton("touch-item");
  // In the place of the skill button: this one never appears in a fight (0168).
  const perceiveButton = makeButton("touch-skill");
  const actionButton = makeButton("touch-action");
  let action = TOUCH_ACTION.INTERACT;
  let stickPointer = null;
  let centre = null;

  zone.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    if (stickPointer !== null) return;
    stickPointer = event.pointerId;
    // Keeps the stick while the thumb slides outside the zone; a pointer already gone cannot be captured.
    try {
      zone.setPointerCapture(event.pointerId);
    } catch (error) {
      // The stick still works inside the zone.
      log.debug("touch.capture.failed", { message: String(error?.message ?? error) });
    }
    centre = { x: event.clientX, y: event.clientY };
    const area = zone.getBoundingClientRect();
    stick.style.left = `${centre.x - area.left - stick.offsetWidth / 2}px`;
    stick.style.top = `${centre.y - area.top - stick.offsetHeight / 2}px`;
    stick.classList.add("touch-held");
    touch.startStick();
  });
  zone.addEventListener("pointermove", (event) => {
    if (event.pointerId !== stickPointer) return;
    const radius = stick.offsetWidth / 2;
    const dx = (event.clientX - centre.x) / radius;
    const dy = (event.clientY - centre.y) / radius;
    const reach = Math.max(1, Math.hypot(dx, dy));
    knob.style.transform = `translate(${(dx / reach) * radius}px, ${(dy / reach) * radius}px)`;
    touch.moveStick(dx, dy);
  });
  const release = (event) => {
    if (event.pointerId !== stickPointer) return;
    letGo();
  };
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) zone.addEventListener(type, release);

  function letGo() {
    stickPointer = null;
    touch.endStick();
    stick.classList.remove("touch-held");
    for (const property of ["left", "top"]) stick.style[property] = "";
    knob.style.transform = "";
  }

  // pointerdown, not click: an attack must start when the thumb lands.
  const onPress = (element, run) =>
    element.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      run(event);
    });
  onPress(attackButton, () => touch.press(TOUCH_ACTION.ATTACK));
  onPress(skillButton, () => touch.press(TOUCH_ACTION.SKILL));
  onPress(carriedButton, () => touch.press(TOUCH_ACTION.CARRIED_SKILL));
  onPress(itemButton, () => touch.press(TOUCH_ACTION.USE_ITEM));
  onPress(perceiveButton, () => touch.press(TOUCH_ACTION.PERCEIVE));
  onPress(actionButton, () => touch.press(action));
  storyHost.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse" && action === TOUCH_ACTION.ADVANCE) touch.press(action);
  });
  host.addEventListener("contextmenu", (event) => event.preventDefault());

  /**
   * @param {{ state: object, runStatus: string, controlMode: string }} snapshot
   * @param {boolean} visible Whether the player uses the touch screen.
   */
  function update({ state, runStatus, controlMode }, visible) {
    const shown = visible && controlMode === CONTROL_MODE.MANUAL && runStatus === RUN_STATUS.RUNNING;
    const talking = getActiveDialogue(state, data) !== null;
    action = talking ? TOUCH_ACTION.ADVANCE : TOUCH_ACTION.INTERACT;
    if (host.hidden === shown) {
      host.hidden = !shown;
      if (!shown && stickPointer !== null) letGo();
    }
    if (!shown) return;
    const prompt = talking ? null : getInteractionPrompt(state, data);
    const fight = getFightActions(state, data);
    const device = fight?.device;
    const label = talking ? text.advanceButton : device ? `${text.deviceAction}${device.problem ? ` ${text.skillProblem[device.problem]}` : ""}` : prompt ? prompt.action ?? text.interact[prompt.kind] : text.interactButton;
    if (actionButton.textContent !== label) actionButton.textContent = label;
    actionButton.classList.toggle("touch-ready", talking || prompt !== null || device?.problem === null);
    attackButton.classList.toggle("touch-ready", getEncounterView(state, data)?.status === "active");
    for (const [button, skill, label] of [[skillButton, fight?.skill, text.skillButton], [carriedButton, fight?.carried, fight?.carried?.name]]) {
      show(button, skill, skill?.problem ? `${label} ${text.skillProblem[skill.problem]}` : label, !skill?.problem);
    }
    show(perceiveButton, canPerceive({ story: state, world: state.world, player: state.player }, data), text.perceiveButton, true);
    show(itemButton, fight?.item, `${text.itemButton} ${fight?.item?.count}`, true);
  }

  function show(button, thing, label, ready) {
    button.hidden = !thing;
    if (!thing) return;
    if (button.textContent !== label) button.textContent = label;
    button.classList.toggle("touch-ready", ready);
  }

  return Object.freeze({ update });
}
