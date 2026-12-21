import { useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { errorMessage, request, SOCKET } from "@/lib/api";
import type { GamePublicState, PublicLobbySnapshot } from "@gameon/types";

export function useTvRoom(code: string) {
  const [snapshot, setSnapshot] = useState<PublicLobbySnapshot | null>(null);
  const [game, setGame] = useState<GamePublicState | null>(null);
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let socket: Socket | undefined;
    let active = true;
    const loadGame = () => request<GamePublicState>(`/games/${code}/public`);
    async function connect() {
      try {
        const [room, state] = await Promise.all([
          request<PublicLobbySnapshot>(`/events/${code}`),
          loadGame(),
        ]);
        if (!active) return;
        setSnapshot(room);
        setGame(state);
        socket = io(SOCKET, {
          transports: ["websocket", "polling"],
          auth: { roomCode: code, role: "display" },
        });
        socket.on("lobby:snapshot", setSnapshot);
        socket.on("game:public-state", setGame);
        socket.on("connect", () => {
          setOffline(false);
          void loadGame().then(setGame, () => undefined);
        });
        socket.on("connect_error", () => setOffline(true));
        socket.on("disconnect", () => setOffline(true));
      } catch (e) {
        if (active) setError(errorMessage(e, "Room unavailable"));
      }
    }
    void connect();
    return () => {
      active = false;
      socket?.disconnect();
    };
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
