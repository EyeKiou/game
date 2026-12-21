import type { GameHostState, LobbySnapshot, Participant } from "@gameon/types";

/**
 * The server sends presence and profiles with the lobby, but scores and eliminations
 * only with the game. Using either one alone shows stale players.
 */
export function mergePeople(
  lobby: LobbySnapshot,
  game: GameHostState,
): Participant[] {
  const scores = new Map(game.participantPrivateState.map((p) => [p.id, p]));
  return lobby.participants.map((p) => {
    const { employeeScore, audienceScore, competitionStatus } =
      scores.get(p.id) ?? p;
    return { ...p, employeeScore, audienceScore, competitionStatus };
  });
}
