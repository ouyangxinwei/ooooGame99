/**
 * @module rules/puzzles
 * Responsibility: the one set of rules all water puzzles share (0149, design puzzle-design section 4): operate a part,
 *   work out what follows, solve, start again. A puzzle itself is data.
 * Owns state: none (pure functions over state.puzzles, flags and events).
 * Public API: PUZZLE_REASON, withPuzzleFlags(flags, puzzles, data, chapterId?) -> flags, getPuzzlePlaces(puzzle, puzzles) -> { partId: position },
 *   isPuzzleFlag(flagId, data), getNextPosition(position, part, cycle), findPuzzleTarget({ story, player }, data),
 *   operatePuzzle({ story, player, puzzles }, target, data) -> { story, puzzles, events }
 * Depends on: rules/constants, rules/movement, rules/story
 *
 * A puzzle of data.puzzles:
 *   { id, chapterId?, areaId, eventId, solvedWhen?, keepsMoving?, isSwitch?, saysWhen?, seenBefore?, parts: { partId: { positions, start, fallsBack? } },
 *     flags: [{ id, when: [condition, ...] }] }
 * Its flags are worked out from where the parts stand, in order, and are true when any one condition holds. They are
 * kept in state.flags like all others, so that water, gates and texts follow them without knowing of puzzles. A
 * condition holds when everything it names does:
 *   at: { partId: [positions] }; flags / flagsNot: [ids of flags worked out before];
 *   sum: { partId: factor }, plus?, min?, max?: the weighted sum of positions lies within min..max.
 * With a chapterId (0191) its flags are only there from that chapter on: a save of chapter 1 knows nothing of the water
 * in chapter 2. It is solved when its event is completed: by the flag solvedWhen, or without it by an ordinary interaction at the
 * place to be reached. Solved parts no longer move, except where keepsMoving lets the player walk back. One that is only
 * switched to and fro, with nothing to find out, is marked isSwitch and needs no hints (0200).
 * saysWhen: { flagId: dialogueId } (0207): what is said each time that flag of its own comes on (the first
 * of them, in place of a part's own words; the words of the solution come before it). seenBefore: { flag, places }:
 * how its parts are seen until something else sets it going; nothing else follows from it.
 * The lines of its event's dialogueId, if it has one, are shown as a notice when it is solved (0205).
 * A thing to operate is an interactable of kind "puzzle": { puzzleId, partId, cycle? } moves the part to the next
 * position, or the next of cycle; without partId it puts the whole puzzle back to its start. actions names what operating it
 * does from each position (shown to the player), says what the player is told when it comes to one: { position: text }.
 */
import { RULE_EVENT } from "./constants.js";
import { isBodyBlocked } from "./movement.js";
import { completeEvent, explainInteraction, findNearestInteractable } from "./story.js";

/** The speaker of lines that are seen, not said. */
const OBSERVED = "观察";

export const PUZZLE_REASON = Object.freeze({ IN_THE_WAY: "in_the_way", FELL_BACK: "fell_back" });

/**
 * The flags with those of every puzzle as its parts stand now; the same object for a game without puzzles.
 * @param {string} [chapterId] The chapter the player is in; puzzles of later ones do not count yet. Without it all do.
 */
export function withPuzzleFlags(flags, puzzles, data, chapterId) {
  const all = Object.values(data.puzzles).filter((puzzle) => !chapterId || !puzzle.chapterId || puzzle.chapterId <= chapterId);
  if (all.length === 0) return flags;
  const next = { ...flags };
  for (const puzzle of all) {
    const places = getPuzzlePlaces(puzzle, puzzles);
    for (const { id, when } of puzzle.flags) {
      if (when.some((condition) => holds(condition, places, next))) next[id] = true;
      else delete next[id];
    }
  }
  return next;
}

/** Where each part stands; a puzzle never touched is not in the state. */
export function getPuzzlePlaces(puzzle, puzzles) {
  return puzzles[puzzle.id] ?? getStart(puzzle);
}

function getStart({ parts }) {
  return Object.fromEntries(Object.entries(parts).map(([id, { start }]) => [id, start]));
}

function holds({ at = {}, flags = [], flagsNot = [], sum, plus = 0, min = -Infinity, max = Infinity }, places, known) {
  if (!Object.entries(at).every(([partId, positions]) => positions.includes(places[partId]))) return false;
  if (!flags.every((id) => known[id] === true) || flagsNot.some((id) => known[id] === true)) return false;
  if (!sum) return true;
  const total = Object.entries(sum).reduce((all, [partId, factor]) => all + factor * places[partId], plus);
  return total >= min && total <= max;
}

/** Whether this flag follows a puzzle's parts instead of being set once by an event. */
export function isPuzzleFlag(flagId, data) {
  return Object.values(data.puzzles ?? {}).some((puzzle) => puzzle.flags.some(({ id }) => id === flagId));
}

/** The thing of a puzzle an interact intent would operate now, or null. */
export function findPuzzleTarget({ story, player }, data) {
  const target = findNearestInteractable(story.progress.areaId, player, data, story.flags)?.target;
  return target?.kind === "puzzle" && explainInteraction(story, player, target.id, data) === null ? target : null;
}

/**
 * Operate it. Refused while the player stands where the water would come or the way would go. A part that falls back
 * (the wrong one of several ways) is seen to move and changes nothing.
 */
export function operatePuzzle({ story, player, puzzles }, target, data) {
  const { areaId } = story.progress;
  const puzzle = data.puzzles[target.puzzleId];
  const { partId } = target;
  const context = { areaId, puzzleId: puzzle.id, targetId: target.id, ...(partId ? { partId } : {}) };
  const report = (type, more) => ({ type, level: "INFO", context: { ...context, ...more } });
  const rejected = (reason) => ({ story, puzzles, events: [report(RULE_EVENT.PUZZLE_REJECTED, { reason, ...(data.text.puzzles[reason] ? { hint: data.text.puzzles[reason] } : {}) })] });
  if (puzzle.parts[partId]?.fallsBack) return rejected(PUZZLE_REASON.FELL_BACK);

  const before = getPuzzlePlaces(puzzle, puzzles);
  const places = partId ? { ...before, [partId]: getNextPosition(before[partId], puzzle.parts[partId], target.cycle) } : getStart(puzzle);
  const nextPuzzles = { ...puzzles, [puzzle.id]: places };
  const flags = withPuzzleFlags(story.flags, nextPuzzles, data, story.progress.chapterId);
  if (isBodyBlocked(player.x, player.y, data.config.playerHalfSize, data.areas[areaId], flags)) return rejected(PUZZLE_REASON.IN_THE_WAY);

  const events = [report(partId ? RULE_EVENT.PUZZLE_MOVED : RULE_EVENT.PUZZLE_RESET, partId ? { from: before[partId], to: places[partId], ...(target.says?.[places[partId]] ? { hint: target.says[places[partId]] } : {}) } : {})];
  for (const { id } of puzzle.flags) {
    if (flags[id] === story.flags[id]) continue;
    events.push({ type: flags[id] ? RULE_EVENT.FLAG_SET : RULE_EVENT.FLAG_CLEARED, level: "DEBUG", context: { areaId, flagId: id, from: !flags[id], to: Boolean(flags[id]), puzzleId: puzzle.id } });
  }
  const spoken = Object.entries(puzzle.saysWhen ?? {}).find(([flagId]) => flags[flagId] && !story.flags[flagId]);
  if (spoken) events[0].context.hint = tell(data.dialogues[spoken[1]].lines);
  let next = { ...story, flags };
  if (puzzle.solvedWhen && flags[puzzle.solvedWhen]) {
    const done = completeEvent(next, data.events[puzzle.eventId], data, "puzzle_solved");
    next = done.story;
    events.push(...done.events);
    // What is seen now, said without stopping the player.
    const seen = data.dialogues[data.events[puzzle.eventId].dialogueId]?.lines;
    if (seen) events[0].context.hint = tell(seen);
  }
  return { story: next, puzzles: nextPuzzles, events };
}

/** Lines as one notice; a person who says them is named. */
function tell(lines) {
  return lines.map(({ speaker, text }) => (speaker === OBSERVED ? text : `${speaker}：${text}`)).join("");
}

/** The next position of a part, or the next of the cycle this thing goes through. */
export function getNextPosition(position, { positions }, cycle) {
  return cycle ? cycle[(cycle.indexOf(position) + 1) % cycle.length] : (position + 1) % positions;
}
