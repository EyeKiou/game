import type {
  GameModuleMetadata,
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
  LEADERBOARD: { en: "Leaderboard", el: "Κατάταξη" },
  FINAL_PODIUM: { en: "Final podium", el: "Τελικό βάθρο" },
};

/** "2 players", "1 to 12 players" or, when there is no practical limit, "Everyone". */
export function playerRange({ minPlayers, maxPlayers }: GameModuleMetadata) {
  if (maxPlayers > 12) return "Everyone";
  return minPlayers === maxPlayers
    ? `${maxPlayers} players`
    : `${minPlayers} to ${maxPlayers} players`;
}

/** Played in the room, so phones have nothing to submit. */
const roomGames = ["find-it-first", "cup-tower"];
export const isRoomGame = (gameId: string) => roomGames.includes(gameId);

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
  "describe-the-word": [
    ["correct-word", "Correct word (+1)"],
    ["next-prompt", "Next word"],
  ],
  "find-it-first": [["next-prompt", "Next challenge"]],
  "cup-tower": [["next-prompt", "Next challenge"]],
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
  const modes: SelectionMode[] =
    game.maxPlayers === 2
      ? ["DUEL"]
      : game.maxPlayers > 12
        ? ["ALL_EMPLOYEES", "MULTI", "TEAMS", "DUEL", "SINGLE"]
        : ["MULTI", "TEAMS", "DUEL", "SINGLE"];
  return modes
    .filter((mode) => mode !== "SINGLE" || game.minPlayers === 1)
    .map((value) => ({ value, label: selectionLabels[value] }));
}

type Bilingual = { en?: string; el?: string };
const normalize = (text?: string) =>
  text?.normalize("NFKC").trim().toLocaleLowerCase();

/** Same comparison the server uses: either language counts. */
export function matchesAnswer(value: string, answer?: Bilingual) {
  return (
    !!answer &&
    [answer.en, answer.el].some((text) => normalize(text) === normalize(value))
  );
}
