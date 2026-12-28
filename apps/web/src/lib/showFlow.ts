import { refereeStyle } from "./games";
import type { GameHostState } from "@gameon/types";

export const showSteps = [
  "Contestants",
  "Play",
  "Score",
  "Leaderboard",
] as const;

export type HostRequest = [path: string, body: unknown];
export type NextStep = {
  /** Index in showSteps, or null before and after the show. */
  step: number | null;
  label: string;
  hint: string;
  disabled?: boolean;
  requests: HostRequest[];
};

const control = (action: string): HostRequest => ["control", { action }];

/**
 * After the last game: the audience predicts the winner on their phones, the TV
 * shows the votes as bars, then the podium reveals who actually won.
 */
function finale(game: GameHostState, showWinner: HostRequest[]): NextStep {
  const votes = game.audienceVotes?.length ?? 0;
  const toggleVoting = control("toggle-voting");
  if (game.audienceVotingEnabled)
    return votes
      ? {
          step: 3,
          label: "Show vote results",
          hint: `${votes} vote${votes === 1 ? "" : "s"} in. Close the vote and show the bars.`,
          requests: [toggleVoting, control("reveal-votes")],
        }
      : {
          step: 3,
          label: "Skip to the winner",
          hint: "Waiting for votes. Phones show every player to pick from.",
          requests: [toggleVoting, ...showWinner],
        };
  if (game.audienceResults?.length)
    return {
      step: 3,
      label: "Show the winner",
      hint: "The audience has spoken. Now the real result.",
      requests: showWinner,
    };
  return {
    step: 3,
    label: "Open the audience vote",
    hint: "That was the last game. Everyone predicts the winner on their phone.",
    requests: [toggleVoting],
  };
}

/** The one thing the host should do next, and the requests that do it. */
export function nextStep(game: GameHostState): NextStep {
  const advance = control("next-step");
  const toggleBoard = control("toggle-leaderboard");
  const showBoard = game.leaderboardVisible ? [] : [toggleBoard];
  const hideBoard = game.leaderboardVisible ? [toggleBoard] : [];

  switch (game.state) {
    case "LOBBY":
      return {
        step: null,
        label: "Start show",
        hint: game.queue.length
          ? `${game.queue.length} in the playlist. Start when everyone has joined.`
          : "Add at least one game to start.",
        disabled: game.queue.length === 0,
        requests: [...hideBoard, control("start")],
      };
    case "GAME_INTRO":
    case "CONTESTANT_SELECTION": {
      // selectedPlayers still holds the previous game's contestants; the spotlight marks a fresh pick.
      const picked =
        game.state === "CONTESTANT_SELECTION" && game.spotlight.active;
      return {
        step: 0,
        label: "Start round",
        hint: picked
          ? "Ready when you are."
          : "Everyone can see the rules now. Choose who plays.",
        disabled: !picked,
        requests: [["selection", { action: "confirm" }]],
      };
    }
    case "ROUND_ACTIVE":
      return {
        step: 1,
        label: "End round",
        hint: refereeStyle(game.currentGame?.id ?? "")
          ? "You are the referee. The leaderboard opens by itself once there is a winner."
          : "Questions move on by themselves after a correct answer or when time runs out. The last one opens the leaderboard.",
        requests: [advance],
      };
    case "ROUND_REVIEW":
      return {
        step: 2,
        label: "Show leaderboard",
        hint: "Give points, or play another question.",
        requests: [advance, advance, ...showBoard],
      };
    case "SCORE_UPDATE":
      return {
        step: 2,
        label: "Show leaderboard",
        hint: "Give points, then show the leaderboard.",
        requests: [advance, ...showBoard],
      };
    case "LEADERBOARD":
      return game.queue.length > 1
        ? {
            step: 3,
            label: "Next game",
            hint: `Up next: ${game.queue[1]!.title.en}`,
            requests: [...hideBoard, advance],
          }
        : finale(game, [...showBoard, advance]);
    case "FINAL_PODIUM":
      return {
        step: null,
        label: "Back to lobby",
        hint: "The winner is on the TV.",
        requests: [...hideBoard, advance],
      };
  }
}
