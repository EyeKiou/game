import type { GamePublicState, PublicParticipant } from "@gameon/types";

export interface StageSide {
  id: string;
  name: string;
  /** Absent when the side is a team. */
  person?: PublicParticipant;
  out: boolean;
  won: boolean;
  goals: number;
}

/** Everyone competing in a party game with their standing: players, or teams when teams play. */
export function stageSides(
  game: Pick<GamePublicState, "moduleState" | "selectedPlayers" | "teams">,
): StageSide[] {
  const { goals, outIds, winnerIds } = game.moduleState;
  const ids = goals?.map((g) => g.id) ?? game.selectedPlayers.map((p) => p.id);
  return ids.flatMap((id) => {
    const person = game.selectedPlayers.find((p) => p.id === id);
    const name = person?.firstName ?? game.teams.find((t) => t.id === id)?.name;
    if (!name) return [];
    return {
      id,
      name,
      person,
      out: !!outIds?.includes(id),
      won: !!winnerIds?.includes(id),
      goals: goals?.find((g) => g.id === id)?.count ?? 0,
    };
  });
}
