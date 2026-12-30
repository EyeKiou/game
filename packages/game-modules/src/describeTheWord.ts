import type { GameAction, GameContext } from "@gameon/game-sdk";
import type { Participant, WordTurnView } from "@gameon/types";
import type { ChallengeState } from "./builtins";

/** Every team describes this many times, with a new describer each time. */
export const TURNS_PER_TEAM = 2;
export const WORD_POINTS = 20;

/** A team, or everyone together when there are no teams. */
export type WordSide = { id: string; name?: string; memberIds: string[]; words: number };
export type WordTurns = {
  sides: WordSide[];
  number: number;
  giverId: string;
  giverName: string;
  /** Who describes next, chosen when the buzzer goes so they can get ready. */
  next?: { giverId: string; giverName: string };
  /** Everyone who has described, oldest first. */
  givers: string[];
};

const total = (turns: WordTurns) => turns.sides.length * TURNS_PER_TEAM;
const sideAt = (turns: WordTurns, number: number) => turns.sides[number % turns.sides.length]!;
export const isLastTurn = (turns?: WordTurns) => !turns || turns.number + 1 >= total(turns);
export const wordSide = (state: ChallengeState) =>
  state.turns ? sideAt(state.turns, state.turns.number) : undefined;

/** The member who has waited longest to describe, passing over anyone who left. */
function pickGiver(side: WordSide, givers: string[], players: readonly Participant[]) {
  const here = side.memberIds.filter((id) => players.find((p) => p.id === id)?.connected);
  const able = here.length ? here : side.memberIds;
  const giverId = [...able].sort((a, b) => givers.lastIndexOf(a) - givers.lastIndexOf(b))[0]!;
  return { giverId, giverName: players.find((p) => p.id === giverId)?.firstName ?? "" };
}

export function startTurns(sides: Array<Omit<WordSide, "words">>, context: GameContext): WordTurns {
  const fresh = sides.map((side) => ({ ...side, words: 0 }));
  const giver = pickGiver(fresh[0]!, [], context.players);
  return { sides: fresh, number: 0, givers: [giver.giverId], ...giver };
}

const nextWord = (state: ChallengeState) => ({
  index: (state.index + 1) % Math.max(1, state.items.length),
  revealed: false,
});

/**
 * The host's buttons. Each one names the word or turn it was pressed for, so a double tap
 * does nothing. Returns undefined for actions that belong to other games.
 */
export function wordAction(state: ChallengeState, action: GameAction, context: GameContext): ChallengeState | undefined {
  const { turns } = state;
  const { index, turn } = (action.payload ?? {}) as { index?: number; turn?: number };
  if (action.type === "correct-word" || action.type === "skip-word") {
    if (!turns || state.expired || (index !== undefined && index !== state.index)) return state;
    if (action.type === "skip-word") return { ...state, ...nextWord(state) };
    const side = sideAt(turns, turns.number);
    return {
      ...state,
      ...nextWord(state),
      turns: { ...turns, sides: turns.sides.map((s) => (s === side ? { ...s, words: s.words + 1 } : s)) },
    };
  }
  if (action.type === "next-turn") {
    if (!turns || isLastTurn(turns) || (turn !== undefined && turn !== turns.number)) return state;
    const side = sideAt(turns, turns.number + 1);
    // The announced describer may have left in the meantime.
    const ready = turns.next && context.players.find((p) => p.id === turns.next!.giverId)?.connected;
    const giver = ready ? turns.next! : pickGiver(side, turns.givers, context.players);
    return {
      ...state,
      ...nextWord(state),
      expired: false,
      startedAt: context.now,
      turns: { ...turns, ...giver, number: turns.number + 1, next: undefined, givers: [...turns.givers, giver.giverId] },
    };
  }
  return undefined;
}

/** Time is up: whoever is next can get ready. */
export function endTurn(state: ChallengeState, context: GameContext): ChallengeState {
  const { turns } = state;
  if (!turns || isLastTurn(turns)) return { ...state, expired: true };
  const next = pickGiver(sideAt(turns, turns.number + 1), turns.givers, context.players);
  return { ...state, expired: true, turns: { ...turns, next } };
}

/** What every screen may know about the turn. Never the word. */
export function turnView(state: ChallengeState): WordTurnView | undefined {
  const { turns } = state;
  if (!turns) return undefined;
  const side = sideAt(turns, turns.number);
  return {
    number: turns.number + 1,
    total: total(turns),
    sideId: side.id,
    sideName: side.name,
    memberIds: side.memberIds,
    giverId: turns.giverId,
    giverName: turns.giverName,
    ended: state.expired,
    next: isLastTurn(turns)
      ? undefined
      : { sideName: sideAt(turns, turns.number + 1).name, giverName: turns.next?.giverName },
    sides: turns.sides.map(({ id, name, words }) => ({ id, name, words })),
  };
}
