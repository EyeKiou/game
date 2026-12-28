import { useCallback, useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { errorMessage, request, SOCKET } from "@/lib/api";
import { roomToken } from "@/lib/account";
import { accountSession } from "@/lib/session";
import type {
  GameHostState,
  GameModuleMetadata,
  LobbySnapshot,
} from "@gameon/types";

/** Sends one host request to this room. Resolves to false, and shows the reason, if it fails. */
export type Send = (
  path: string,
  body?: unknown,
  method?: string,
) => Promise<boolean>;

const lockedMessage = () =>
  accountSession.token()
    ? "This room is not in your account. Ask its host for the host token."
    : "Log in with the account that created this room.";

/** Everything the host screen needs: live room state plus `game` and `event` senders. */
export function useHostRoom(code: string) {
  const [token, setToken] = useState("");
  const [snapshot, setSnapshot] = useState<LobbySnapshot | null>(null);
  const [game, setGame] = useState<GameHostState | null>(null);
  const [catalog, setCatalog] = useState<GameModuleMetadata[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let socket: Socket | undefined;
    let active = true;
    async function connect() {
      try {
        const saved = await roomToken(code);
        if (!active) return;
        if (!saved) return setError(lockedMessage());
        const headers = { "x-host-token": saved };
        const loadGame = () =>
          request<GameHostState>(`/games/${code}/host`, { headers });
        const [room, engine, games] = await Promise.all([
          request<LobbySnapshot>(`/events/${code}/host`, { headers }),
          loadGame(),
          request<GameModuleMetadata[]>(`/games/${code}/catalog`, { headers }),
        ]);
        if (!active) return;
        setToken(saved);
        setSnapshot(room);
        setGame(engine);
        setCatalog(games);
        socket = io(SOCKET, {
          transports: ["websocket", "polling"],
          auth: { roomCode: code, role: "host", token: saved },
        });
        socket.on("lobby:host-snapshot", setSnapshot);
        socket.on("game:host-state", setGame);
        socket.on("connect", () => {
          setError("");
          void loadGame().then(setGame, () => undefined);
        });
        socket.on("connect_error", () =>
          setError("Live connection lost. Trying to reconnect…"),
        );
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

  const send = useCallback(
    async (url: string, body: unknown, method: string) => {
      try {
        await request(url, {
          method,
          headers: { "x-host-token": token },
          body: body === undefined ? undefined : JSON.stringify(body),
        });
        setError("");
        return true;
      } catch (e) {
        setError(errorMessage(e, "That did not work. Please try again."));
        return false;
      }
    },
    [token],
  );
  const sendGame: Send = useCallback(
    (path, body, method = "POST") =>
      send(`/games/${code}/${path}`, body, method),
    [code, send],
  );
  const sendEvent: Send = useCallback(
    (path, body, method = "POST") =>
      send(`/events/${code}/${path}`, body, method),
    [code, send],
  );

  /** Shows a renamed or re-covered game everywhere on the host page at once. */
  const updateCatalog = useCallback(
    (meta: GameModuleMetadata) =>
      setCatalog((list) => list.map((g) => (g.id === meta.id ? meta : g))),
    [],
  );

  return {
    token,
    snapshot,
    game,
    catalog,
    updateCatalog,
    error,
    setError,
    sendGame,
    sendEvent,
  };
}
