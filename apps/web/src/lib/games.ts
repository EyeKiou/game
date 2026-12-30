import type {
  GameModuleMetadata,
  GamePublicState,
  GameState,
  SelectionMode,
} from "@gameon/types";

export const stateLabels: Record<GameState, { en: string; el: string }> = {
  LOBBY: { en: "Lobby", el: "Αναμονή" },
  GAME_INTRO: { en: "Up next", el: "Επόμενο παιχνίδι" },
  CONTESTANT_SELECTION: {
    en: "Choosing contestants",
    el: "Επιλογή διαγωνιζομένων",
  },
  ROUND_ACTIVE: { en: "Round in progress", el: "Ο γύρος ξεκίνησε" },
  ROUND_REVIEW: { en: "Checking answers", el: "Έλεγχος απαντήσεων" },
  SCORE_UPDATE: { en: "Updating scores", el: "Ενημέρωση βαθμολογίας" },
  LEADERBOARD: { en: "Round over", el: "Τέλος γύρου" },
  FINAL_PODIUM: { en: "Final podium", el: "Τελικό βάθρο" },
};

/** Answered or out of time, with the next question on its way. The clock is stopped, not paused. */
export const isQuestionClosed = ({
  state,
  timer,
}: Pick<GamePublicState, "state" | "timer">) =>
  state === "ROUND_ACTIVE" && !timer.endsAt && !timer.paused;

/** "2 players", "1 to 12 players" or, when there is no practical limit, "Everyone". */
export function playerRange({ minPlayers, maxPlayers }: GameModuleMetadata) {
  if (maxPlayers > 12) return "Everyone";
  return minPlayers === maxPlayers
    ? `${maxPlayers} players`
    : `${minPlayers} to ${maxPlayers} players`;
}

/** Played in the room, so phones have nothing to submit. */
const partyGames: Record<string, "race" | "knockout" | "count"> = {
  "find-it-first": "race",
  "cup-tower": "race",
  "balloon-burst": "race",
  "toilet-paper-race": "race",
  "plate-wind": "race",
  "balloon-battle": "knockout",
  "cup-balance-battle": "knockout",
  "ping-pong-football": "count",
  "waist-pendulum": "count",
  "shake-the-box": "count",
  "candy-cane-fishing": "count",
  "elephant-bowling": "count",
  "bottle-flip": "count",
};
/** After the buzzer the host names the winner. The other two go on to a new challenge or instruction. */
export const refereeEndsRound = (gameId: string) =>
  isRoomGame(gameId) &&
  gameId !== "find-it-first" &&
  gameId !== "cup-balance-battle";
/** How the host referees a party game, or undefined for every other game. */
export const refereeStyle = (gameId: string) => partyGames[gameId];

/** What the host counts: the button label, and the words for screen readers and the TV. */
const counts: Record<
  string,
  { button: string; unit: string; remaining?: boolean }
> = {
  "ping-pong-football": { button: "Goal", unit: "goals" },
  "waist-pendulum": { button: "Cup", unit: "cups down" },
  // The balls still in the box are what everyone watches, so this one counts down.
  "shake-the-box": { button: "Ball out", unit: "balls left", remaining: true },
  "candy-cane-fishing": { button: "Candy", unit: "candy canes moved" },
  "elephant-bowling": { button: "Cup", unit: "cups down" },
  "bottle-flip": { button: "Flip", unit: "flips landed" },
};
export const countLabels = (gameId: string) =>
  counts[gameId] ?? { button: "Point", unit: "points" };

export const isRoomGame = (gameId: string) => gameId in partyGames;

/** Worth a second round with new players. The quiz games would only repeat their questions. */
export const canPlayAgain = (gameId: string) =>
  isRoomGame(gameId) || gameId === "describe-the-word";

/** The server scores these answers itself, so the host has nothing to mark. */
const autoScoredGames = [
  "fastest-finger",
  "grand-final",
  "comeback-challenge",
  "picture-duel",
  "who-is-it",
  "spin-and-solve",
];
export const isAutoScored = (gameId: string) =>
  autoScoredGames.includes(gameId);

/** Extra host buttons for each game: [server action, label]. */
export const roundActions: Record<
  string,
  Array<[action: string, label: string]>
> = {
  "fastest-finger": [
    ["reveal", "Reveal answer"],
    ["next-prompt", "Next question"],
  ],
  "picture-duel": [
    ["reveal", "Reveal answer"],
    ["next-image", "Next image"],
  ],
  "who-is-it": [
    ["reveal", "Reveal identity"],
    ["next-prompt", "Next identity"],
  ],
  "spin-and-solve": [
    ["reveal", "Reveal solution"],
    ["next-prompt", "Next puzzle"],
  ],
  "find-it-first": [["next-prompt", "Next challenge"]],
  "cup-tower": [["next-prompt", "Next challenge"]],
  "cup-balance-battle": [["next-prompt", "New instruction"]],
  "comeback-challenge": [
    ["reveal", "Reveal answer"],
    ["next-prompt", "Next question"],
  ],
  "grand-final": [
    ["reveal", "Reveal answer"],
    ["next-stage", "Next stage"],
  ],
};

const selectionLabels: Record<SelectionMode, string> = {
  SINGLE: "One player",
  DUEL: "Two players",
  MULTI: "Several players",
  TEAMS: "Balanced teams",
  ALL_EMPLOYEES: "Everyone",
};

/** Only the formats this game accepts, with the most natural one first. */
export function selectionModes(game: GameModuleMetadata) {
  const style = refereeStyle(game.id);
  // Football has two goals, so two sides. In a knockout it is every player for themselves.
  const modes: SelectionMode[] = style
    ? game.id === "ping-pong-football"
      ? ["DUEL", "TEAMS"]
      : style === "knockout"
        ? ["MULTI"]
        : ["MULTI", "TEAMS"]
    : game.id === "describe-the-word"
      ? ["TEAMS", "MULTI"]
      : game.id === "mystery-gifts"
        ? ["SINGLE", "MULTI"]
        : game.maxPlayers === 2
          ? ["DUEL"]
          : game.maxPlayers > 12
            ? ["ALL_EMPLOYEES", "MULTI", "TEAMS", "DUEL", "SINGLE"]
            : ["MULTI", "TEAMS", "DUEL", "SINGLE"];
  return modes
    .filter((mode) => mode !== "SINGLE" || game.minPlayers === 1)
    .map((value) => ({ value, label: selectionLabels[value] }));
}

type Bilingual = { en?: string; el?: string };
/** A secret word and the words nobody may say. */
export type SampleWord = {
  word?: Bilingual;
  taboo?: { en?: string[]; el?: string[] };
};
const normalize = (text?: string) =>
  text?.normalize("NFKC").trim().toLocaleLowerCase();

/** Same comparison the server uses: either language counts. */
export function matchesAnswer(value: string, answer?: Bilingual) {
  return (
    !!answer &&
    [answer.en, answer.el].some((text) => normalize(text) === normalize(value))
  );
}
