/**
 * @module rules/data-check-puzzles
 * Responsibility: consistency checks for the water puzzles (0149), and what the flags are along an autopilot plan.
 * Owns state: none.
 * Public API: checkPuzzleData(data) -> string[] problems, createPlanFlags(data, plan?) -> { flags, follow(step) }
 * Depends on: rules/puzzles
 */
import { getNextPosition, getPuzzlePlaces, withPuzzleFlags } from "./puzzles.js";

const PUZZLE_KEYS = new Set(["id", "chapterId", "areaId", "eventId", "solvedWhen", "keepsMoving", "isSwitch", "saysWhen", "seenBefore", "parts", "flags"]);
const PART_KEYS = new Set(["positions", "start", "fallsBack"]);
const CONDITION_KEYS = new Set(["at", "flags", "flagsNot", "sum", "plus", "min", "max"]);
// More states than this and nobody can keep the puzzle in mind either.
const MOST_STATES = 5000;

/** @param {object} data Assembled game data. @returns {string[]} */
export function checkPuzzleData(data) {
  const problems = [];
  const puzzles = Object.values(data.puzzles ?? {});
  const misshapen = puzzles.filter((puzzle) => !isWellFormed(puzzle));
  if (misshapen.length > 0) return misshapen.map((puzzle) => `puzzle ${puzzle?.id}: parts, flags or a condition are not written as rules/puzzles needs them`);
  const targets = Object.values(data.interactables ?? {}).filter(({ kind }) => kind === "puzzle");
  for (const target of targets) problems.push(...checkTarget(target, data));
  for (const puzzle of puzzles) {
    const own = targets.filter(({ puzzleId }) => puzzleId === puzzle.id);
    const found = checkPuzzle(puzzle, own, data);
    problems.push(...found);
    if (found.length === 0 && problems.length === 0) problems.push(...checkSolvable(puzzle, own, data));
  }
  for (const event of Object.values(data.events ?? {})) {
    if (event.kind !== "puzzle") continue;
    if (!puzzles.some(({ id, eventId }) => id === event.puzzleId && eventId === event.id)) problems.push(`event ${event.id}: puzzle ${event.puzzleId} is missing or not linked to it`);
    if (event.dialogueId !== undefined && !(data.dialogues?.[event.dialogueId]?.lines?.length > 0)) problems.push(`event ${event.id}: dialogue ${event.dialogueId} is missing or empty`);
    problems.push(...checkOpening(event, data));
  }
  const setByEvents = new Set(Object.values(data.events ?? {}).flatMap((event) => event.onComplete?.setFlags ?? []));
  // A part shows water by a flag of its own area's puzzle.
  for (const area of Object.values(data.areas ?? {})) {
    const here = new Set(puzzles.filter(({ areaId }) => areaId === area.id).flatMap(({ flags }) => flags.map(({ id }) => id)));
    for (const { id, kind, look, wetWhenFlag } of area.markers ?? []) {
      if (wetWhenFlag !== undefined && !(kind === "puzzle" && here.has(wetWhenFlag))) problems.push(`marker ${area.id}/${id}: wetWhenFlag ${wetWhenFlag} is not a flag of a puzzle here`);
      if (kind === "puzzle" && typeof look !== "string") problems.push(`marker ${area.id}/${id}: a part of a puzzle needs a look`);
    }
  }
  const owned = puzzles.flatMap(({ flags }) => (flags ?? []).map(({ id }) => id));
  owned.forEach((id, index) => {
    if (setByEvents.has(id) || owned.indexOf(id) !== index) problems.push(`puzzle flag ${id}: belongs to more than one puzzle or event`);
  });
  if (owned.length > 0) problems.push(...checkLastingUse(new Set(owned), data));
  return problems;
}

/** The flags as they are after the steps followed so far: those events set, and those of the puzzles' parts. */
export function createPlanFlags(data, { startsWithFlags = [] } = {}) {
  const flags = { ...withPuzzleFlags({}, {}, data), ...Object.fromEntries(startsWithFlags.map((id) => [id, true])) };
  let puzzles = {};
  const complete = (event) => (event?.onComplete?.setFlags ?? []).forEach((id) => { flags[id] = true; });
  function follow(step) {
    if (step.kind === "interact" || step.kind === "combat") complete(data.events?.[step.eventId]);
    const { puzzleId, partId } = step.kind === "operate" ? data.interactables?.[step.targetId] ?? {} : {};
    if (!Object.hasOwn(data.puzzles ?? {}, String(puzzleId))) return;
    const puzzle = data.puzzles[puzzleId];
    puzzles = { ...puzzles, [puzzleId]: { ...getPuzzlePlaces(puzzle, puzzles), [partId]: step.to } };
    const next = withPuzzleFlags(flags, puzzles, data);
    for (const { id } of puzzle.flags) delete flags[id];
    Object.assign(flags, next);
    if (flags[puzzle.solvedWhen]) complete(data.events?.[puzzle.eventId]);
  }
  return { flags, follow };
}

/** What must be done before the parts can be moved (0187): only flags, each with a line that says so. */
function checkOpening({ id, requires, refusalHints = [] }, data) {
  if (requires === undefined) return [];
  const flags = requires.flags ?? [];
  const ok = Object.keys(requires).every((key) => key === "flags") && flags.length > 0 && flags.every((flagId) => Object.hasOwn(data.flags ?? {}, flagId) && refusalHints.some(({ flag, text }) => flag === flagId && text));
  return ok ? [] : [`event ${id}: a puzzle can only require known flags, each with a refusal hint`];
}

function checkTarget(target, data) {
  const where = `interactable ${target.id}`;
  const puzzle = Object.hasOwn(data.puzzles ?? {}, String(target.puzzleId)) ? data.puzzles[target.puzzleId] : null;
  if (!puzzle || puzzle.areaId !== target.areaId) return [`${where}: puzzle ${target.puzzleId} is missing or in another area`];
  if (target.eventId !== undefined) return [`${where}: a part of a puzzle has no event of its own`];
  if (target.partId === undefined) return target.cycle === undefined ? [] : [`${where}: a cycle needs a part`];
  const part = puzzle.parts?.[target.partId];
  if (!part) return [`${where}: part ${target.partId} is missing`];
  const { cycle, actions, says = {} } = target;
  if (actions !== undefined && !(Array.isArray(actions) && actions.length === part.positions && actions.every(isText))) return [`${where}: needs one action for each position of its part`];
  if (!Object.entries(says).every(([position, text]) => isPosition(Number(position), part) && isText(text))) return [`${where}: says needs a text for a position of its part`];
  const ok = cycle === undefined || (Array.isArray(cycle) && cycle.length > 1 && new Set(cycle).size === cycle.length && cycle.every((position) => isPosition(position, part)));
  return ok ? [] : [`${where}: cycle must name two or more different positions of its part`];
}

const isText = (value) => typeof value === "string" && value.trim() !== "";

function checkPuzzle(puzzle, own, data) {
  const where = `puzzle ${puzzle.id}`;
  const problems = Object.keys(puzzle).filter((key) => !PUZZLE_KEYS.has(key)).map((key) => `${where}: unknown field ${key}`);
  if (!data.areas?.[puzzle.areaId]) problems.push(`${where}: area ${puzzle.areaId} is missing`);
  const parts = Object.entries(puzzle.parts ?? {});
  if (parts.length === 0) problems.push(`${where}: has no parts`);
  for (const [id, part] of parts) {
    if (!(Number.isInteger(part.positions) && part.positions > 1) || !isPosition(part.start, part)) problems.push(`${where}: part ${id} needs two or more positions and a start among them`);
    if (!Object.keys(part).every((key) => PART_KEYS.has(key)) || (part.fallsBack !== undefined && !(part.fallsBack === true && part.start === 0))) problems.push(`${where}: part ${id} has an unknown field, or falls back to something else than 0`);
    if (!own.some(({ partId }) => partId === id)) problems.push(`${where}: nothing moves part ${id}`);
  }
  // Otherwise a player could not start again (design section 5). Where everything but the solution falls back there
  // is nothing to put back.
  const moving = parts.filter(([, part]) => !part.fallsBack);
  if ((moving.length !== 1 || moving[0][1].positions > 2) && !own.some(({ partId }) => partId === undefined)) problems.push(`${where}: nothing puts it back to its start`);

  const known = new Set();
  for (const { id, when } of puzzle.flags ?? []) {
    if (!Object.hasOwn(data.flags ?? {}, id)) problems.push(`${where}: flag ${id} is missing`);
    if (!Array.isArray(when) || when.length === 0) problems.push(`${where}: flag ${id} has no condition`);
    for (const condition of when ?? []) {
      const partIds = [...Object.keys(condition.at ?? {}), ...Object.keys(condition.sum ?? {})];
      const ok = Object.keys(condition).length > 0 && Object.keys(condition).every((key) => CONDITION_KEYS.has(key)) &&
        partIds.every((partId) => Object.hasOwn(puzzle.parts ?? {}, partId)) &&
        Object.entries(condition.at ?? {}).every(([partId, positions]) => positions.length > 0 && positions.every((position) => isPosition(position, puzzle.parts[partId]) && !(puzzle.parts[partId].fallsBack && position > 0))) &&
        Object.values(condition.sum ?? {}).every(Number.isFinite) &&
        (condition.sum !== undefined) === (condition.min !== undefined || condition.max !== undefined) &&
        !(condition.min > condition.max) &&
        (condition.sum !== undefined || condition.plus === undefined) &&
        ["plus", "min", "max"].every((key) => condition[key] === undefined || Number.isFinite(condition[key])) &&
        ["at", "sum", "flags", "flagsNot"].every((key) => condition[key] === undefined || Object.keys(condition[key]).length > 0) &&
        [...(condition.flags ?? []), ...(condition.flagsNot ?? [])].every((flagId) => known.has(flagId));
      if (!ok) problems.push(`${where}: flag ${id} has a condition with an unknown or empty part, position, number or key, a sum without a limit, or a flag not worked out before it`);
    }
    known.add(id);
  }
  for (const [flagId, dialogueId] of Object.entries(puzzle.saysWhen ?? {})) {
    if (!known.has(flagId) || !(data.dialogues?.[dialogueId]?.lines?.length > 0)) problems.push(`${where}: saysWhen ${flagId} needs a flag of its own and a dialogue with lines`);
  }
  if (puzzle.seenBefore !== undefined) {
    const { flag, places = {} } = puzzle.seenBefore;
    const needed = data.events?.[puzzle.eventId]?.requires?.flags ?? [];
    // Moved already, a part would not be seen where it is.
    if (!needed.includes(flag) || Object.keys(places).length === 0 || !Object.entries(places).every(([id, position]) => Object.hasOwn(puzzle.parts, id) && isPosition(position, puzzle.parts[id]))) problems.push(`${where}: seenBefore needs a flag its event asks for, and positions of its parts`);
  }
  if (puzzle.isSwitch !== undefined && !(puzzle.isSwitch === true && puzzle.keepsMoving === true)) problems.push(`${where}: isSwitch is only for a puzzle that keepsMoving`);
  const event = data.events?.[puzzle.eventId];
  if (puzzle.solvedWhen !== undefined) {
    if (!known.has(puzzle.solvedWhen)) problems.push(`${where}: solvedWhen ${puzzle.solvedWhen} is not one of its flags`);
    if (event?.kind !== "puzzle" || event.puzzleId !== puzzle.id || event.areaId !== puzzle.areaId) problems.push(`${where}: event ${puzzle.eventId} is not its puzzle event in the same area`);
    // Moved on, it would come undone while its event stays completed.
    if (puzzle.keepsMoving !== undefined) problems.push(`${where}: keepsMoving is only for a puzzle without solvedWhen`);
  } else if (!event || event.kind === "puzzle") problems.push(`${where}: without solvedWhen it needs an ordinary event that ends it`);
  return problems;
}

/** Tries every way of operating it from the start: it is not solved yet, and it can be. */
function checkSolvable(puzzle, own, data) {
  const where = `puzzle ${puzzle.id}`;
  if (puzzle.solvedWhen === undefined) return [];
  const isSolved = (places) => withPuzzleFlags({}, { [puzzle.id]: places }, data)[puzzle.solvedWhen] === true;
  const start = getPuzzlePlaces(puzzle, {});
  if (isSolved(start)) return [`${where}: is solved from the start`];
  const seen = new Set([JSON.stringify(start)]);
  const open = [start];
  for (const places of open) {
    for (const { partId, cycle } of own) {
      if (partId === undefined || puzzle.parts[partId].fallsBack) continue;
      const next = { ...places, [partId]: getNextPosition(places[partId], puzzle.parts[partId], cycle) };
      if (isSolved(next)) return [];
      if (seen.has(JSON.stringify(next))) continue;
      seen.add(JSON.stringify(next));
      open.push(next);
      if (seen.size > MOST_STATES) return [`${where}: has more than ${MOST_STATES} states`];
    }
  }
  return [`${where}: cannot be solved`];
}

/** A flag that can go out again must not be what the story or a save relies on: the puzzle's event sets one for that. */
function checkLastingUse(owned, data) {
  const uses = [
    ...Object.values(data.events ?? {}).map((event) => [`event ${event.id}`, [...(event.requires?.flags ?? []), ...(event.requires?.flagsNot ?? [])]]),
    ...Object.values(data.areas ?? {}).flatMap((area) => (area.exits ?? []).map((exit) => [`exit ${exit.id}`, exit.requiresFlags ?? []])),
    ...Object.values(data.checkpoints ?? {}).map((checkpoint) => [`checkpoint ${checkpoint.id}`, [...(checkpoint.requiresFlags ?? []), checkpoint.untilFlag]]),
  ];
  return uses.flatMap(([where, flagIds]) => flagIds.filter((id) => owned.has(id)).map((id) => `${where}: flag ${id} follows a puzzle and can go out again`));
}

/** Whether the other checks can read it at all. */
function isWellFormed(puzzle) {
  const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
  const isOptional = (value, test) => value === undefined || test(value);
  return isObject(puzzle) && isObject(puzzle.parts) && Object.values(puzzle.parts).every(isObject) && Array.isArray(puzzle.flags) &&
    puzzle.flags.every((flag) => isObject(flag) && Array.isArray(flag.when) && flag.when.every((condition) =>
      isObject(condition) && isOptional(condition.at, (at) => isObject(at) && Object.values(at).every(Array.isArray)) && isOptional(condition.sum, isObject) &&
      isOptional(condition.flags, Array.isArray) && isOptional(condition.flagsNot, Array.isArray)));
}

function isPosition(value, { positions }) {
  return Number.isInteger(value) && value >= 0 && value < positions;
}

