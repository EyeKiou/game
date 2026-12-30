import type { GameAction, GameContext } from "@gameon/game-sdk";
import type { GameModuleMetadata, PublicModuleView } from "@gameon/types";
import type { ChallengeState } from "./builtins";

/** Games played in the room with props. Phones only watch; the host is the referee. */
export const partyGames: Record<
  | "balloon-burst"
  | "balloon-battle"
  | "cup-balance-battle"
  | "toilet-paper-race"
  | "ping-pong-football"
  | "plate-wind"
  | "waist-pendulum"
  | "shake-the-box"
  | "candy-cane-fishing"
  | "elephant-bowling"
  | "bottle-flip",
  Omit<GameModuleMetadata, "id" | "cover">
> = {
  "balloon-burst": {
    title: { en: "Balloon Burst Challenge", el: "Πρόκληση Μπαλονιών" },
    description: {
      en: "Pump your balloon up to the marker before anyone else.",
      el: "Φουσκώστε το μπαλόνι σας ως το σημάδι πριν από όλους.",
    },
    type: "physical",
    languageCompatibility: "all",
    defaultDurationSec: 60,
    supportsAudienceVoting: true,
    minPlayers: 2,
    maxPlayers: 4,
    equipment: {
      en: ["Identical balloons", "Manual pumps", "Measuring marker"],
      el: ["Ίδια μπαλόνια", "Χειροκίνητες τρόμπες", "Σημάδι μέτρησης"],
    },
  },
  "balloon-battle": {
    title: { en: "Balloon Battle Arena", el: "Αρένα Μπαλονιών" },
    description: {
      en: "Protect the balloon on your ankle and pop everyone else's.",
      el: "Προστατέψτε το μπαλόνι στον αστράγαλό σας και σκάστε των άλλων.",
    },
    type: "physical",
    languageCompatibility: "all",
    defaultDurationSec: 120,
    supportsAudienceVoting: true,
    minPlayers: 3,
    maxPlayers: 10,
    equipment: {
      en: ["Balloons", "String or ribbon"],
      el: ["Μπαλόνια", "Σπάγκος ή κορδέλα"],
    },
  },
  "cup-balance-battle": {
    title: { en: "Cup Balance Battle", el: "Μάχη Ισορροπίας" },
    description: {
      en: "Keep a cup on your head while following surprise instructions.",
      el: "Κρατήστε ένα ποτήρι στο κεφάλι ακολουθώντας απρόβλεπτες οδηγίες.",
    },
    type: "physical",
    languageCompatibility: "all",
    // The clock runs once per instruction.
    defaultDurationSec: 15,
    supportsAudienceVoting: true,
    minPlayers: 2,
    maxPlayers: 10,
    equipment: {
      en: ["One empty plastic cup per player"],
      el: ["Ένα άδειο πλαστικό ποτήρι ανά παίκτη"],
    },
  },
  "toilet-paper-race": {
    title: { en: "Toilet Paper Race", el: "Αγώνας Χαρτιού Υγείας" },
    description: {
      en: "Be the first to unroll a whole roll without tearing it.",
      el: "Ξετυλίξτε πρώτοι ολόκληρο το ρολό χωρίς να το σκίσετε.",
    },
    type: "physical",
    languageCompatibility: "all",
    defaultDurationSec: 60,
    supportsAudienceVoting: true,
    minPlayers: 2,
    maxPlayers: 6,
    equipment: {
      en: ["One identical toilet paper roll per player"],
      el: ["Ένα ίδιο ρολό χαρτί υγείας ανά παίκτη"],
    },
  },
  "ping-pong-football": {
    title: { en: "Ping-Pong Air Football", el: "Ποδόσφαιρο με Καλαμάκια" },
    description: {
      en: "Blow the ball through a straw into the other goal. First to three wins.",
      el: "Φυσήξτε το μπαλάκι με καλαμάκι στο αντίπαλο τέρμα. Στα τρία γκολ κερδίζετε.",
    },
    type: "physical",
    languageCompatibility: "all",
    defaultDurationSec: 180,
    supportsAudienceVoting: true,
    minPlayers: 2,
    maxPlayers: 4,
    equipment: {
      en: ["Ping-pong ball", "One straw per player", "Table with two goals"],
      el: ["Μπαλάκι πινγκ πονγκ", "Ένα καλαμάκι ανά παίκτη", "Τραπέζι με δύο τέρματα"],
    },
  },
  "plate-wind": {
    title: { en: "Plate Wind Challenge", el: "Πρόκληση Ανέμου" },
    description: {
      en: "Fan a light ball to the target with nothing but a plate.",
      el: "Σπρώξτε ένα ελαφρύ μπαλάκι ως τον στόχο με τον αέρα ενός πιάτου.",
    },
    type: "physical",
    languageCompatibility: "all",
    defaultDurationSec: 60,
    supportsAudienceVoting: true,
    minPlayers: 2,
    maxPlayers: 4,
    equipment: {
      en: ["One handheld plate per player", "One lightweight ball per player", "A marked target per player"],
      el: ["Ένα πιάτο ανά παίκτη", "Ένα ελαφρύ μπαλάκι ανά παίκτη", "Ένας σημειωμένος στόχος ανά παίκτη"],
    },
  },
  "waist-pendulum": {
    title: { en: "Waist Pendulum Challenge", el: "Πρόκληση Εκκρεμούς" },
    description: {
      en: "Swing the ball on your belt and knock down ten cups, no hands.",
      el: "Κουνήστε την μπάλα της ζώνης σας και ρίξτε δέκα ποτήρια χωρίς χέρια.",
    },
    type: "physical",
    languageCompatibility: "all",
    defaultDurationSec: 60,
    supportsAudienceVoting: true,
    minPlayers: 2,
    maxPlayers: 4,
    equipment: {
      en: ["One adjustable belt with a soft ball on a string per player", "Ten plastic cups per player"],
      el: ["Μία ρυθμιζόμενη ζώνη με μαλακή μπάλα σε σχοινί ανά παίκτη", "Δέκα πλαστικά ποτήρια ανά παίκτη"],
    },
  },
  "shake-the-box": {
    title: { en: "Shake the Box", el: "Κούνα το Κουτί" },
    description: {
      en: "Shake eight ping-pong balls out of the box on your back.",
      el: "Κουνηθείτε και αδειάστε οκτώ μπαλάκια από το κουτί στην πλάτη σας.",
    },
    type: "physical",
    languageCompatibility: "all",
    defaultDurationSec: 60,
    supportsAudienceVoting: true,
    minPlayers: 2,
    maxPlayers: 4,
    equipment: {
      en: ["One open box with a waist strap per player", "Eight ping-pong balls per player"],
      el: ["Ένα ανοιχτό κουτί με ζώνη μέσης ανά παίκτη", "Οκτώ μπαλάκια πινγκ πονγκ ανά παίκτη"],
    },
  },
  "candy-cane-fishing": {
    title: { en: "Candy Cane Fishing", el: "Ψάρεμα με Ζαχαρωτά Μπαστουνάκια" },
    description: {
      en: "Hook five candy canes from one cup to the other, no hands.",
      el: "Μεταφέρετε πέντε μπαστουνάκια από το ένα ποτήρι στο άλλο χωρίς χέρια.",
    },
    type: "physical",
    languageCompatibility: "all",
    defaultDurationSec: 60,
    supportsAudienceVoting: true,
    minPlayers: 2,
    maxPlayers: 4,
    equipment: {
      en: ["One belt with a hanging plastic candy cane hook per player", "Five plastic candy canes per player", "Two cups per player"],
      el: ["Μία ζώνη με κρεμαστό πλαστικό γάντζο ανά παίκτη", "Πέντε πλαστικά μπαστουνάκια ανά παίκτη", "Δύο ποτήρια ανά παίκτη"],
    },
  },
  "elephant-bowling": {
    title: { en: "Elephant Bowling", el: "Μπόουλινγκ Ελέφαντα" },
    description: {
      en: "Swing your trunk and knock down ten cups.",
      el: "Κουνήστε την προβοσκίδα σας και ρίξτε δέκα ποτήρια.",
    },
    type: "physical",
    languageCompatibility: "all",
    defaultDurationSec: 60,
    supportsAudienceVoting: true,
    minPlayers: 2,
    maxPlayers: 4,
    equipment: {
      en: ["One headband with a fabric trunk and soft ball per player", "Ten plastic cups per player"],
      el: ["Μία κορδέλα κεφαλιού με υφασμάτινη προβοσκίδα και μαλακή μπάλα ανά παίκτη", "Δέκα πλαστικά ποτήρια ανά παίκτη"],
    },
  },
  "bottle-flip": {
    title: { en: "Bottle Flip Challenge", el: "Πρόκληση με Μπουκάλια" },
    description: {
      en: "Flip the bottle and land it upright. First to three wins.",
      el: "Πετάξτε το μπουκάλι να σταθεί όρθιο. Στις τρεις επιτυχίες κερδίζετε.",
    },
    type: "physical",
    languageCompatibility: "all",
    defaultDurationSec: 90,
    supportsAudienceVoting: true,
    minPlayers: 2,
    maxPlayers: 6,
    equipment: {
      en: ["One identical, partly filled plastic bottle per player", "A flat table"],
      el: ["Ένα ίδιο, μισογεμάτο πλαστικό μπουκάλι ανά παίκτη", "Ένα επίπεδο τραπέζι"],
    },
  },
};

/**
 * What a player or team has to reach to win, and the cue each step plays. Races are over
 * at one: the first to finish.
 */
const counters: Record<string, { target: number; cue: string }> = {
  "find-it-first": { target: 1, cue: "point" },
  "cup-tower": { target: 1, cue: "point" },
  "balloon-burst": { target: 1, cue: "point" },
  "toilet-paper-race": { target: 1, cue: "point" },
  "plate-wind": { target: 1, cue: "point" },
  "ping-pong-football": { target: 3, cue: "goal" },
  "waist-pendulum": { target: 10, cue: "point" },
  "shake-the-box": { target: 8, cue: "point" },
  "candy-cane-fishing": { target: 5, cue: "point" },
  "elephant-bowling": { target: 10, cue: "point" },
  "bottle-flip": { target: 3, cue: "flip" },
};
export const scoreCue = (gameId: string) => counters[gameId]?.cue;

const knockoutGames = ["balloon-battle", "cup-balance-battle"];
/** Games the host referees: everything above, Find It First and Cup Tower. */
export const isPartyGame = (gameId: string) =>
  gameId in counters || knockoutGames.includes(gameId);

/**
 * When time runs out nobody may have finished, so the host names the winner. Find It First
 * and Cup Balance Battle go on to the next prompt instead.
 */
export const refereeEndsRound = (gameId: string) =>
  isPartyGame(gameId) && gameId !== "find-it-first" && gameId !== "cup-balance-battle";

/** Where the prompts start or continue. Only Cup Balance Battle draws at random, never the same twice in a row. */
export function partyPrompt(
  gameId: string,
  count: number,
  current: number | null,
  random = 0,
) {
  if (gameId !== "cup-balance-battle" || count < 2)
    return current === null ? 0 : (current + 1) % Math.max(1, count);
  if (current === null) return Math.floor(random * count);
  const next = Math.floor(random * (count - 1));
  return next >= current ? next + 1 : next;
}

/**
 * Host actions that only party games have. Returns undefined for the shared actions,
 * and the same state when the action does not apply.
 */
export function partyAction(
  gameId: string,
  state: ChallengeState,
  action: GameAction,
  context: GameContext,
): ChallengeState | undefined {
  const payload = (action.payload ?? {}) as {
    participantId?: string;
    sideId?: string;
    delta?: number;
  };
  const decided = Object.values(state.adjudication).includes("CORRECT");
  if (action.type === "next-prompt") {
    const index = partyPrompt(gameId, state.items.length, state.index, context.random);
    const next = { ...state, index, revealed: false, startedAt: context.now, expired: false };
    // A new instruction continues the same battle; in the other games it is a new round.
    return gameId === "cup-balance-battle"
      ? next
      : { ...next, adjudication: {}, outIds: [], goals: {} };
  }
  if (action.type === "knock-out" || action.type === "back-in") {
    const id = payload.participantId;
    const out = state.outIds ?? [];
    const leaving = action.type === "knock-out";
    if (
      !knockoutGames.includes(gameId) || decided || !id ||
      !state.selectedIds.includes(id) || out.includes(id) === leaving
    )
      return state;
    const outIds = leaving ? [...out, id] : out.filter((other) => other !== id);
    const standing = state.selectedIds.filter((other) => !outIds.includes(other));
    return {
      ...state,
      outIds,
      adjudication: standing.length === 1 ? { [standing[0]!]: "CORRECT" } : {},
    };
  }
  if (action.type === "name-winner") {
    const id = payload.sideId;
    const sides = knockoutGames.includes(gameId) ? state.selectedIds : (state.sideIds ?? []);
    if (!refereeEndsRound(gameId) || !state.expired || decided || !id || !sides.includes(id) || state.outIds?.includes(id))
      return state;
    return { ...state, adjudication: { [id]: "CORRECT" } };
  }
  if (action.type === "goal") {
    const id = payload.sideId;
    const target = counters[gameId]?.target;
    if (!target || decided || !id || !state.sideIds?.includes(id))
      return state;
    const before = state.goals?.[id] ?? 0;
    // Several cups can fall at once, so a step may be larger than one.
    const step = Math.trunc(Number(payload.delta ?? 1)) || 0;
    const count = Math.max(0, Math.min(target, before + step));
    if (count === before) return state;
    return {
      ...state,
      goals: { ...state.goals, [id]: count },
      adjudication: count >= target ? { [id]: "CORRECT" } : {},
    };
  }
  return undefined;
}

/** What every screen may see about the round: who is out, the goals and the winner. */
export function partyView(
  gameId: string,
  state: ChallengeState,
): Partial<PublicModuleView> {
  if (!isPartyGame(gameId)) return {};
  return {
    winnerIds: Object.keys(state.adjudication).filter(
      (id) => state.adjudication[id] === "CORRECT",
    ),
    ...(knockoutGames.includes(gameId) ? { outIds: state.outIds ?? [] } : {}),
    ...(counters[gameId]
      ? {
          goals: (state.sideIds ?? []).map((id) => ({ id, count: state.goals?.[id] ?? 0 })),
          goalTarget: counters[gameId].target,
        }
      : {}),
  };
}
