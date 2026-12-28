import { useEffect, useState } from "react";
import { errorMessage } from "@/lib/api";
import { watchRoom } from "@/lib/live";
import type {
  GamePublicState,
  PublicLobbySnapshot,
  TvLive,
} from "@gameon/types";

export function useTvRoom(code: string) {
  const [snapshot, setSnapshot] = useState<PublicLobbySnapshot | null>(null);
  const [game, setGame] = useState<GamePublicState | null>(null);
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const room = watchRoom<TvLive>({
      code,
      role: "tv",
      onUpdate(update) {
        setSnapshot(update.snapshot);
        setGame(update.game);
      },
      onOnline: (online) => setOffline(!online),
      onRefused: (e) => setError(errorMessage(e, "Room unavailable")),
    });
    return room.stop;
  }, [code]);

  return { snapshot, game, error, offline };
}

/**
 * Steps the highlight through the candidates while contestants are being chosen.
 * With reduced motion the roulette is skipped and only the chosen players light up.
 */
export function useSpotlight(spotlight?: GamePublicState["spotlight"]) {
  const [highlighted, setHighlighted] = useState("");
  useEffect(() => {
    if (!spotlight?.active || !spotlight.candidateIds.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let index = 0;
    const id = window.setInterval(() => {
      setHighlighted(
        spotlight.candidateIds[index % spotlight.candidateIds.length]!,
      );
      index += 1;
    }, 140);
    return () => window.clearInterval(id);
  }, [spotlight]);
  return (id: string) =>
    !!spotlight?.active &&
    (highlighted === id || spotlight.winnerIds.includes(id));
}
