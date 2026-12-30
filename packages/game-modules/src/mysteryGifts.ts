import type { GameAction, GameContext } from "@gameon/game-sdk";
import type { GiftView } from "@gameon/types";
import type { ChallengeState } from "./builtins";

export type Gifts = {
  /** Which item each box holds, first box first. Only the host may see this. */
  order: number[];
  /** Whose turn it is to pick. */
  pickerId?: string;
  pickerName: string;
  /** Chosen by the host for this game and still to pick. */
  waiting: string[];
  /** Everyone who has had a turn. */
  picked: string[];
  /** This player has opened a box and has no second chance. */
  done: boolean;
  /** Goes up with every opened box and every new player, so phones start clean. */
  step: number;
};

const looks = ["🎄", "🎁", "⭐", "🔔", "❄️", "🎅"];

/** The same number always gives the same order, so the module stays pure. */
function shuffled(count: number, random = 0) {
  const order = Array.from({ length: count }, (_, i) => i);
  let seed = Math.floor(random * 2 ** 32);
  for (let i = count - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((seed / 2 ** 32) * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return order;
}

export const wrapGifts = (count: number, random?: number): Gifts => ({
  order: shuffled(count, random),
  pickerName: "",
  waiting: [],
  picked: [],
  done: false,
  step: 0,
});

/** Rooms saved before the boxes were shuffled have none of this yet. */
const giftsOf = (state: ChallengeState): Gifts =>
  state.gifts ?? {
    ...wrapGifts(0),
    order: state.items.map((_, i) => i),
    pickerId: state.selectedIds[0],
  };

const isBox = (state: ChallengeState, id?: string) =>
  !!id && giftsOf(state).order.some((_, i) => String(i + 1) === id);

/** The box a player tapped that the host has not opened yet. */
export const pendingBox = (state: ChallengeState) =>
  state.selectedBoxId && !state.claimedBoxIds.includes(state.selectedBoxId) ? state.selectedBoxId : undefined;

export const allOpened = (state: ChallengeState) =>
  state.items.length > 0 && state.claimedBoxIds.length >= state.items.length;

/** The gift on show, once its box is open. */
export const openedGift = (state: ChallengeState) => (state.revealed ? state.items[state.index] : undefined);

export function pickRefusal(state: ChallengeState, participantId: string, boxId: string) {
  const { pickerId, done } = giftsOf(state);
  if (participantId !== pickerId) return "Only the selected player can choose a gift";
  if (done || pendingBox(state)) return "You already picked a box";
  if (!isBox(state, boxId)) return "Choose one of the boxes";
  if (state.claimedBoxIds.includes(boxId)) return "That box is already open";
  return undefined;
}

function turnFor(state: ChallengeState, pickerId: string, waiting: string[], context: GameContext): ChallengeState {
  const gifts = giftsOf(state);
  return {
    ...state,
    revealed: false,
    selectedBoxId: undefined,
    responses: {},
    selectedIds: [pickerId],
    gifts: {
      ...gifts,
      pickerId,
      pickerName: context.players.find((p) => p.id === pickerId)?.firstName ?? "",
      waiting: waiting.filter((id) => id !== pickerId),
      picked: [...gifts.picked, pickerId],
      done: false,
      step: gifts.step + 1,
    },
  };
}

/** The host's buttons. Returns the same state when a tap changes nothing, such as a double tap. */
export function giftAction(state: ChallengeState, action: GameAction, context: GameContext): ChallengeState | undefined {
  const gifts = giftsOf(state);
  const { participantIds = [], participantId, boxId, step } = (action.payload ?? {}) as {
    participantIds?: string[];
    participantId?: string;
    boxId?: string;
    step?: number;
  };
  if (action.type === "selection-confirmed")
    return participantIds[0]
      ? { ...turnFor(state, participantIds[0], participantIds, context), startedAt: context.now }
      : state;
  if (action.type === "reveal-box") {
    const id = boxId ?? pendingBox(state);
    if (!id || !isBox(state, id) || gifts.done || !gifts.pickerId || state.claimedBoxIds.includes(id)) return state;
    const index = gifts.order[Number(id) - 1]!;
    return {
      ...state,
      index,
      revealed: true,
      selectedBoxId: id,
      responses: {},
      claimedBoxIds: [...state.claimedBoxIds, id],
      gifts: { ...gifts, done: !state.items[index]?.again, step: gifts.step + 1 },
    };
  }
  if (action.type === "next-player") {
    // participantIds holds everyone who may play, in the engine's fair order.
    if (pendingBox(state) || (step !== undefined && step !== gifts.step)) return state;
    const may = (id: string) => participantIds.includes(id);
    const next =
      (participantId && may(participantId) ? participantId : undefined) ??
      gifts.waiting.find(may) ??
      participantIds.find((id) => !gifts.picked.includes(id)) ??
      participantIds.find((id) => id !== gifts.pickerId) ??
      participantIds[0];
    return next ? turnFor(state, next, gifts.waiting, context) : state;
  }
  return undefined;
}

export const giftBoxes = (state: ChallengeState) =>
  giftsOf(state).order.map((_, i) => {
    const id = String(i + 1);
    return {
      id,
      label: `${looks[i % looks.length]} ${id}`,
      claimed: state.claimedBoxIds.includes(id),
      selected: state.selectedBoxId === id,
    };
  });

/** What every screen may know. Never what is inside a closed box. */
export function giftView(state: ChallengeState): GiftView {
  const { pickerId, pickerName, done, step } = giftsOf(state);
  return {
    pickerId,
    pickerName,
    done,
    step,
    again: !!openedGift(state)?.again && !allOpened(state),
  };
}
