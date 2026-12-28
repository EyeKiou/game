import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage, request } from "@/lib/api";
import { roomToken } from "@/lib/account";
import { watchRoom } from "@/lib/live";
import { accountSession } from "@/lib/session";
import type {
  GameHostState,
  GameModuleMetadata,
  HostLive,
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

  const refresh = useRef(() => {});

  useEffect(() => {
    let room: ReturnType<typeof watchRoom> | undefined;
    let active = true;
    async function connect() {
      try {
        const saved = await roomToken(code);
        if (!active) return;
        if (!saved) return setError(lockedMessage());
        const headers = { "x-host-token": saved };
        const games = await request<GameModuleMetadata[]>(
          `/games/${code}/catalog`,
          { headers },
        );
        if (!active) return;
        setToken(saved);
        setCatalog(games);
        let online = true;
        room = watchRoom<HostLive>({
          code,
          role: "host",
          headers,
          onUpdate(update) {
            setSnapshot(update.snapshot);
            setGame(update.game);
          },
          onOnline(now) {
            // Only on a change, so a message about a refused action stays readable.
            if (now === online) return;
            online = now;
            setError(now ? "" : "Live connection lost. Trying to reconnect…");
          },
          onRefused: (e) => setError(errorMessage(e, "Room unavailable")),
        });
        refresh.current = room.refresh;
      } catch (e) {
        if (active) setError(errorMessage(e, "Room unavailable"));
      }
    }
    void connect();
    return () => {
      active = false;
      room?.stop();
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
        refresh.current();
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
