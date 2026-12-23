/**
 * @module rules/data-check-choices
 * Responsibility: consistency checks for a choice that cannot be taken back (0208, an event of kind "choice").
 * Owns state: none (pure functions).
 * Public API: checkChoice(event, data) -> string[], getSetFlags(event) -> string[]
 * Depends on: none
 *
 * { kind: "choice", areaId, requires?, options: { name: { ask, dialogueId, setFlags } }, unfinished,
 * unfinishedVariants?: [{ flag, text }], onComplete? }: an
 * interactable with option: name asks (ask, after unfinished while a commission is open), and starts it once the player agrees.
 */
const isText = (value) => typeof value === "string" && value.trim() !== "";

/** Every flag an event can set, whichever option is chosen. */
export function getSetFlags({ onComplete, options }) {
  return [...(onComplete?.setFlags ?? []), ...Object.values(options ?? {}).flatMap(({ setFlags }) => setFlags ?? [])];
}

export function checkChoice(event, data) {
  const where = `event ${event.id}`;
  const options = Object.entries(event.options ?? {});
  const problems = options.length < 2 ? [`${where}: a choice needs two options or more`] : [];
  if (!isText(event.unfinished)) problems.push(`${where}: a choice needs the words for an unfinished commission`);
  for (const { flag, text } of event.unfinishedVariants ?? []) if (!isText(text) || !Object.hasOwn(data.flags ?? {}, String(flag))) problems.push(`${where}: words for an unfinished commission wait for the unknown flag ${flag}, or are empty`);
  const targets = Object.values(data.interactables ?? {}).filter(({ eventId }) => eventId === event.id);
  for (const { id, areaId, option } of targets) if (areaId !== event.areaId || !Object.hasOwn(event.options ?? {}, String(option))) problems.push(`interactable ${id}: is no option of ${event.id} in its area`);
  for (const [name, { ask, dialogueId, setFlags }] of options) {
    if (!isText(ask) || !(data.dialogues?.[dialogueId]?.lines?.length > 0)) problems.push(`${where}: option ${name} needs a question and a dialogue`);
    if (!(setFlags?.length > 0) || !setFlags.every((id) => Object.hasOwn(data.flags ?? {}, id))) problems.push(`${where}: option ${name} sets no known flag`);
    if (targets.filter(({ option }) => option === name).length !== 1) problems.push(`${where}: option ${name} needs one thing to choose it at`);
  }
  const all = getSetFlags(event);
  if (new Set(all).size !== all.length) problems.push(`${where}: its options must not share a flag`);
  return problems;
}
