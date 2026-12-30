import { expect, test } from "vitest";
import { gameContent, gameModules } from "../../../../packages/game-modules/src";

const m = gameModules.find((x) => x.id === "spin-and-solve")!;
const players = [
  { id: "a", category: "EMPLOYEE" },
  { id: "b", category: "EMPLOYEE" },
  { id: "guest", category: "GUEST" },
] as never[];
const at = (now: number, items?: unknown[]) => ({ roomCode: "TEST", now, players, config: { items } });
/** MERRY CHRISTMAS, with a and b as contestants. */
const start = (context = at(0)) =>
  m.onHostAction(
    m.onStart(m.createInitialState(), context),
    { type: "selection-confirmed", payload: { participantIds: ["a", "b"] } },
    context,
  );
type State = ReturnType<typeof start>;
const send = (state: State, id: string, letter: string, now = 0) => m.onPlayerInput(state, id, { answer: letter }, at(now));
const refused = (state: State, id: string, letter: string, now = 0) => m.refuseInput!(state, id, { answer: letter }, at(now));
const points = (state: State, id: string, letter: string) => m.scorePlayerInput!(state, id, { answer: letter }, at(0));

test("a player may send letter after letter while they are right", () => {
  const state = send(start(), "a", "m");
  expect(refused(state, "a", "e")).toBeUndefined();
  expect(m.getPlayerState(state, "a", "en").submitted).toBe(false);
  expect(m.getPlayerState(send(state, "a", "e"), "b", "en").puzzle).toBe("M E _ _ _   _ _ _ _ _ _ M _ _");
});

test("a wrong letter makes only that player wait five seconds", () => {
  const state = send(start(), "a", "Z", 1000);
  expect(refused(state, "a", "M", 5999)).toMatch("Wait");
  expect(refused(state, "a", "M", 6000)).toBeUndefined();
  expect(refused(state, "b", "M", 1001)).toBeUndefined();
  // The wait ends with the puzzle.
  expect(refused(m.onHostAction(state, { type: "next-prompt" }, at(1001)), "a", "Z", 1002)).toBeUndefined();
});

test("a letter counts once, whoever sent it, and anything else is refused", () => {
  const state = send(start(), "a", "M");
  expect(refused(state, "b", "m")).toMatch("already");
  expect(refused(state, "b", "7")).toMatch("one letter");
  expect(refused(state, "b", " ")).toMatch("one letter");
  expect(m.getPlayerState(state, "b", "en").triedLetters).toEqual(["M"]);
});

test("10 for a letter, 100 for the one that completes the phrase", () => {
  let state = start();
  expect(points(state, "a", "M")).toEqual({ employeePoints: 10, audiencePoints: 0 });
  expect(points(state, "a", "Z")).toEqual({ employeePoints: 0, audiencePoints: 0 });
  expect(points(state, "guest", "M")).toEqual({ employeePoints: 0, audiencePoints: 0 });
  for (const letter of "MERYCHIST") state = send(state, "a", letter);
  expect(m.isSolved!(state)).toBe(false);
  expect(points(state, "b", "A")).toEqual({ employeePoints: 100, audiencePoints: 0 });
  expect(points(state, "guest", "A")).toEqual({ employeePoints: 0, audiencePoints: 10 });
  state = send(state, "b", "A");
  expect(m.isSolved!(state)).toBe(true);
  expect(m.closingCue!(state)).toBe("correct");
});

test("showing the solution closes the puzzle without a winner", () => {
  const state = m.onHostAction(start(), { type: "reveal" }, at(0));
  expect(m.isSolved!(state)).toBe(true);
  expect(m.closingCue!(state)).toBe("buzzer");
});

test("a host's own phrase can have accents, digits and punctuation", () => {
  const items = [{ prompt: { en: "Solve", el: "Βρείτε" }, word: { en: "It's 2027", el: "Καλή χρονιά" } }];
  let state = start(at(0, items));
  expect(m.getPlayerState(state, "a", "en").puzzle).toBe("_ _ ' _   2 0 2 7");
  for (const letter of "ΚΑΛΗΧΡΟΝΙ") state = send(state, "a", letter);
  expect(m.getPlayerState(state, "a", "el").puzzle).toBe("Κ α λ ή   χ ρ ο ν ι ά");
  expect(m.isSolved!(state)).toBe(true);
});

test("every phrase can be finished with the phone's keyboard in its own language", () => {
  const items = gameContent["spin-and-solve"]!;
  expect(items).toHaveLength(9);
  expect(new Set(items.map((i) => i.word!.en)).size).toBe(9);
  for (const { word } of items) {
    expect(word!.en).toMatch(/^[A-Z ]+$/);
    expect(word!.el).toMatch(/^[Α-Ω ]+$/);
  }
});
