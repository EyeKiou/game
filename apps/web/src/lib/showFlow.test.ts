import { describe, expect, it } from "vitest";
import type { GameHostState } from "@gameon/types";
import { nextStep } from "./showFlow";

const game = (state: Partial<GameHostState>) =>
  ({
    queue: [{ title: { en: "A" } }, { title: { en: "B" } }],
    spotlight: { active: false },
    leaderboardVisible: false,
    ...state,
  }) as GameHostState;
const actions = (state: Partial<GameHostState>) =>
  nextStep(game(state)).requests.map(
    ([, body]) => (body as { action: string }).action,
  );

describe("nextStep", () => {
  it("needs a playlist before the show starts", () => {
    expect(nextStep(game({ state: "LOBBY", queue: [] })).disabled).toBe(true);
    expect(nextStep(game({ state: "LOBBY" })).disabled).toBe(false);
  });
  it("needs a fresh pick before a round starts", () => {
    expect(nextStep(game({ state: "CONTESTANT_SELECTION" })).disabled).toBe(
      true,
    );
    const spotlight = { active: true, candidateIds: [], winnerIds: [] };
    expect(
      nextStep(game({ state: "CONTESTANT_SELECTION", spotlight })).disabled,
    ).toBe(false);
  });
  it("shows the leaderboard without switching it off by accident", () => {
    expect(actions({ state: "ROUND_REVIEW" })).toEqual([
      "next-step",
      "next-step",
      "toggle-leaderboard",
    ]);
    expect(
      actions({ state: "ROUND_REVIEW", leaderboardVisible: true }),
    ).toEqual(["next-step", "next-step"]);
  });
  it("hides the leaderboard for the next game and keeps it for the winner", () => {
    expect(actions({ state: "LEADERBOARD", leaderboardVisible: true })).toEqual(
      ["toggle-leaderboard", "next-step"],
    );
    expect(
      actions({ state: "LEADERBOARD", leaderboardVisible: true, queue: [] }),
    ).toEqual(["next-step"]);
  });
});
