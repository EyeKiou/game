import { expect, test } from "vitest";
import { isQuestionClosed } from "./games";

const running = { endsAt: "2026-01-01T00:00:30Z", remainingMs: 0, paused: false };
const stopped = { endsAt: null, remainingMs: 0, paused: false };

test("a question is closed once its clock is stopped, but not while paused", () => {
  const closed = (timer: typeof running | typeof stopped) =>
    isQuestionClosed({ state: "ROUND_ACTIVE", timer });
  expect(closed(running)).toBe(false);
  expect(closed(stopped)).toBe(true);
  expect(closed({ ...stopped, remainingMs: 9000, paused: true })).toBe(false);
});

test("nothing is closed outside a round", () => {
  expect(isQuestionClosed({ state: "GAME_INTRO", timer: stopped })).toBe(false);
});
