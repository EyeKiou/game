import { expect, test } from "vitest";
import { gameContent, gameModules } from "../../../../packages/game-modules/src";

const m = gameModules.find((x) => x.id === "fastest-finger")!;
const person = (id: string, connected = true) =>
  ({ id, connected, category: id.startsWith("guest") ? "GUEST" : "EMPLOYEE" }) as never;
const context = (...players: never[]) => ({ roomCode: "TEST", now: 0, players, config: {} });
const all = context(person("a"), person("b"), person("guest"));
/** The first question, whose answer is Mistletoe, with a and b as contestants. */
const asked = () =>
  m.onHostAction(
    m.onStart(m.createInitialState(), all),
    { type: "selection-confirmed", payload: { participantIds: ["a", "b"] } },
    all,
  );
type State = ReturnType<typeof asked>;
const answer = (state: State, id: string, value = "Mistletoe") =>
  m.onPlayerInput(state, id, { answer: value }, all);

test("the question stays open until every contestant has answered", () => {
  const one = answer(asked(), "a");
  expect(m.isSolved!(one, all)).toBe(false);
  expect(m.isSolved!(answer(one, "b"), all)).toBe(true);
});

test("a guest cannot close the question", () => {
  expect(m.isSolved!(answer(asked(), "guest"), all)).toBe(false);
});

test("a contestant who left does not hold everyone up", () => {
  const one = answer(asked(), "a");
  expect(m.isSolved!(one, context(person("a"), person("b", false)))).toBe(true);
  // Removed from the room altogether.
  expect(m.isSolved!(one, context(person("a")))).toBe(true);
  expect(m.isSolved!(asked(), context(person("a", false), person("b", false)))).toBe(false);
});

test("showing the answer closes the question, so nobody can copy it", () => {
  expect(m.isSolved!(m.onHostAction(asked(), { type: "reveal" }, all), all)).toBe(true);
});

test("the TV only celebrates when somebody was right", () => {
  const wrong = answer(answer(asked(), "a", "Ivy"), "b", "Laurel");
  expect(m.isSolved!(wrong, all)).toBe(true);
  expect(m.closingCue!(wrong)).toBe("buzzer");
  expect(m.closingCue!(answer(answer(asked(), "a", "Ivy"), "b", "Γκι"))).toBe("correct");
});

test("every answer picture is an emoji or a link, never a broken code", () => {
  for (const [id, items] of Object.entries(gameContent))
    for (const image of items.flatMap((i) => [...(i.optionImages ?? []), i.image ?? ""]))
      expect(image, id).not.toMatch(/U[0-9a-f]{4,}/i);
});
