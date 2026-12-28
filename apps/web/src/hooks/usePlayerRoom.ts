import { useEffect, useRef, useState } from "react";
import { API, ApiError, request } from "@/lib/api";
import { watchRoom } from "@/lib/live";
import { playerSession } from "@/lib/session";
import type {
  GamePlayerState,
  Participant,
  PlayerLive,
} from "@gameon/types";

export type ProfileChanges = Pick<
  Participant,
  "firstName" | "department" | "language" | "avatar"
> & {
  /** Left out when unchanged, null to remove the selfie. */
  photoData?: string | null;
};

/** `refused` means it arrived but no longer counts, so sending it again is no use. */
export type SendResult = "accepted" | "refused" | "failed";

/** How often a phone says it is still here. The server waits 45 seconds before it counts as gone. */
const HERE_MS = 20_000;

/** Live state for one phone. `joined` is null until the saved session has been checked. */
export function usePlayerRoom(code: string) {
  const [joined, setJoined] = useState<boolean | null>(null);
  const [participant, setParticipant] = useState<Participant | null>(null);
  const [eventTitle, setEventTitle] = useState("");
  const [game, setGame] = useState<GamePlayerState | null>(null);
  const [live, setLive] = useState(false);

  const refresh = useRef(() => {});

  useEffect(() => {
    const token = playerSession.token(code);
    setJoined(!!token);
    if (!token) return;
    const headers = { "x-session-token": token };
    const saved = playerSession.profile(code);
    if (saved) setParticipant(saved);

    const reconnect = () =>
      request(`/events/${code}/reconnect`, {
        method: "POST",
        body: JSON.stringify({ token }),
      });
    const sayHere = async () => {
      if (document.visibilityState !== "visible") return;
      const { connected } = await request<{ connected: boolean }>(
        `/events/${code}/here`,
        { headers },
      );
      if (!connected) await reconnect();
    };
    const quietly = (work: () => Promise<unknown>) => () =>
      void work().catch(() => undefined);
    const here = quietly(sayHere);
    const arrive = quietly(reconnect);
    const leave = () =>
      void fetch(`${API}/events/${code}/leave`, {
        method: "POST",
        headers,
        keepalive: true,
      }).catch(() => undefined);
    // Coming back with the browser's back button brings the old page to life again.
    const shown = (event: PageTransitionEvent) => {
      if (event.persisted) arrive();
    };

    arrive();
    const heartbeat = window.setInterval(here, HERE_MS);
    document.addEventListener("visibilitychange", here);
    window.addEventListener("pagehide", leave);
    window.addEventListener("pageshow", shown);
    const room = watchRoom<PlayerLive>({
      code,
      role: "player",
      headers,
      onUpdate(update) {
        setEventTitle(update.title);
        setGame(update.game);
        setParticipant(update.participant);
        playerSession.save(code, update.participant);
      },
      onOnline: setLive,
      onRefused: () => setLive(false),
    });
    refresh.current = room.refresh;
    return () => {
      window.clearInterval(heartbeat);
      document.removeEventListener("visibilitychange", here);
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("pageshow", shown);
      room.stop();
    };
  }, [code]);

  async function send(
    path: "player-input" | "audience-vote",
    body: unknown,
  ): Promise<SendResult> {
    try {
      await request(`/games/${code}/${path}`, {
        method: "POST",
        headers: { "x-session-token": playerSession.token(code) ?? "" },
        body: JSON.stringify(body),
      });
      return "accepted";
    } catch (error) {
      return error instanceof ApiError && error.status === 400
        ? "refused"
        : "failed";
    } finally {
      // Also after a failure: the answer may have arrived, or the question closed.
      refresh.current();
    }
  }

  /** Throws with the server's message if the changes are refused. */
  async function updateProfile(changes: ProfileChanges) {
    const saved = await request<{ participant: Participant }>(
      `/events/${code}/profile`,
      {
        method: "POST",
        headers: { "x-session-token": playerSession.token(code) ?? "" },
        body: JSON.stringify(changes),
      },
    );
    setParticipant(saved.participant);
    playerSession.save(code, saved.participant);
  }

  return { joined, participant, eventTitle, game, live, send, updateProfile };
}
