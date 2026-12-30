import { isQuestionClosed, refereeEndsRound, refereeStyle } from "./games";
import type { GameHostState } from "@gameon/types";

export const showSteps = [
  "Contestants",
  "Play",
  "Score",
  "Round over",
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
        hint: game.moduleState?.turn
          ? "Tap Correct or Skip as the team guesses. After the buzzer, call the next describer and start their turn."
          : game.moduleState?.gift
            ? "The player picks a box on their phone, then you open it. Call the next player, or end the round when you like."
            : game.currentGame?.id === "find-it-first"
              ? "You are the referee. Tap the first player to bring the item, and the next challenge starts by itself."
              : refereeEndsRound(game.currentGame?.id ?? "") &&
                  game.currentGame?.id !== "cup-tower" &&
                  isQuestionClosed(game) &&
                  !game.moduleState.winnerIds?.length
                ? "Time is up. Tap the winner, or use End round if there is none."
                : game.currentGame?.id === "cup-tower"
                  ? isQuestionClosed(game) &&
                    !game.moduleState.winnerIds?.length
                    ? "Time is up. Check the towers, then tap the winner. No winner? Use Next challenge or End round."
                    : "You are the referee. Tap the winner as soon as there is one, or check the towers when time runs out."
                  : refereeStyle(game.currentGame?.id ?? "")
                    ? "You are the referee. The round ends by itself once there is a winner."
                    : "Questions move on by themselves once they are answered or when time runs out. The last one ends the round.",
        requests: [advance],
      };
    case "ROUND_REVIEW":
      return {
        step: 2,
        label: "Finish round",
        hint: "Give points, or play another question. The TV shows the scores only when you choose to.",
        requests: [advance, advance],
      };
    case "SCORE_UPDATE":
      return {
        step: 2,
        label: "Finish round",
        hint: "Give points, then finish the round.",
        requests: [advance],
      };
    case "LEADERBOARD":
      return game.queue.length > 1
        ? {
            step: 3,
            label: "Next game",
            hint: `Up next: ${game.queue[1]!.title.en}`,
            requests: [...hideBoard, advance],
          }
        : finale(game, [advance]);
    case "FINAL_PODIUM":
      return {
        step: null,
        label: "Back to lobby",
        hint: "The winner is on the TV.",
        requests: [...hideBoard, advance],
      };
  }
}
