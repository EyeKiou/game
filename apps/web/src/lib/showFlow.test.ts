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
  it("finishes a round without touching the leaderboard", () => {
    expect(actions({ state: "ROUND_REVIEW" })).toEqual([
      "next-step",
      "next-step",
    ]);
    expect(
      actions({ state: "ROUND_REVIEW", leaderboardVisible: true }),
    ).toEqual(["next-step", "next-step"]);
  });
  it("hides the leaderboard for the next game if the host had shown it", () => {
    expect(actions({ state: "LEADERBOARD" })).toEqual(["next-step"]);
    expect(actions({ state: "LEADERBOARD", leaderboardVisible: true })).toEqual(
      ["toggle-leaderboard", "next-step"],
    );
  });
  it("runs the audience vote before revealing the winner", () => {
    const last: Partial<GameHostState> = {
      state: "LEADERBOARD",
      leaderboardVisible: true,
      queue: [],
    };
    expect(actions(last)).toEqual(["toggle-voting"]);
    const vote = { participantId: "a", choice: "Maria" };
    expect(
      actions({ ...last, audienceVotingEnabled: true, audienceVotes: [vote] }),
    ).toEqual(["toggle-voting", "reveal-votes"]);
    expect(
      actions({ ...last, audienceResults: [{ choice: "Maria", votes: 1 }] }),
    ).toEqual(["next-step"]);
  });
  it("lets the host skip a vote nobody answered", () => {
    expect(
      actions({
        state: "LEADERBOARD",
        leaderboardVisible: true,
        queue: [],
        audienceVotingEnabled: true,
        audienceVotes: [],
      }),
    ).toEqual(["toggle-voting", "next-step"]);
  });
});
