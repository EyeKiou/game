import { expect, test } from "vitest";
import { gameModules } from "../../../../packages/game-modules/src";

const context = { roomCode: "TEST", now: 0, players: [], config: {} };
const moduleFor = (id: string) => gameModules.find((m) => m.id === id)!;
const started = (id: string) => moduleFor(id).onStart(moduleFor(id).createInitialState(), context);

test("a correct choice solves the question, in either language", () => {
  const m = moduleFor("comeback-challenge");
  const wrong = m.onPlayerInput(started("comeback-challenge"), "a", { answer: "Arctic" }, context);
  expect(m.isSolved!(wrong)).toBe(false);
  expect(m.isSolved!(m.onPlayerInput(wrong, "b", { answer: "pacific " }, context))).toBe(true);
  expect(m.isSolved!(m.onPlayerInput(wrong, "c", { answer: "Ειρηνικός" }, context))).toBe(true);
});

test("the host marking a player correct solves the prompt", () => {
  const m = moduleFor("picture-duel");
  const state = m.onHostAction(started("picture-duel"), { type: "adjudicate", payload: { participantId: "a", correct: true } }, context);
  expect(m.isSolved!(state)).toBe(true);
});

test("Describe the Word is solved by the host's correct-word button", () => {
  const m = moduleFor("describe-the-word");
  const chosen = m.onHostAction(started("describe-the-word"), { type: "selection-confirmed", payload: { participantIds: ["a"] } }, context);
  expect(m.isSolved!(chosen)).toBe(false);
  expect(m.isSolved!(m.onHostAction(chosen, { type: "correct-word" }, context))).toBe(true);
});

test("Spin & Solve is solved when the last missing letter is found", () => {
  const m = moduleFor("spin-and-solve");
  let state = started("spin-and-solve");
  for (const letter of "MERYCHITA") state = m.onHostAction(state, { type: "letter", payload: { letter } }, context);
  expect(m.isSolved!(state)).toBe(false);
  expect(m.isSolved!(m.onPlayerInput(state, "a", "s", context))).toBe(true);
});

test("Mystery Gifts never auto-advances", () => {
  const m = moduleFor("mystery-gifts");
  expect(m.isSolved!(m.onPlayerInput(started("mystery-gifts"), "a", { boxId: "1" }, context))).toBe(false);
});

const employee = { id: "a", category: "EMPLOYEE" } as never;
const scoring = { ...context, players: [employee] };

test("a correct Picture Duel answer scores 100 for a selected employee", () => {
  const m = moduleFor("picture-duel");
  const chosen = m.onHostAction(started("picture-duel"), { type: "selection-confirmed", payload: { participantIds: ["a"] } }, context);
  expect(m.scorePlayerInput!(chosen, "a", { answer: "japan" }, scoring).employeePoints).toBe(100);
  expect(m.scorePlayerInput!(chosen, "a", { answer: "China" }, scoring).employeePoints).toBe(0);
});

test("only the letter that completes the Spin & Solve phrase scores", () => {
  const m = moduleFor("spin-and-solve");
  let state = m.onHostAction(started("spin-and-solve"), { type: "selection-confirmed", payload: { participantIds: ["a"] } }, context);
  for (const letter of "MERYCHIT") state = m.onHostAction(state, { type: "letter", payload: { letter } }, context);
  expect(m.scorePlayerInput!(state, "a", "a", scoring).employeePoints).toBe(0);
  state = m.onHostAction(state, { type: "letter", payload: { letter: "A" } }, context);
  expect(m.scorePlayerInput!(state, "a", "s", scoring).employeePoints).toBe(100);
});
