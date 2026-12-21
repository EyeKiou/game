import { useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { request, SOCKET } from "@/lib/api";
import { playerSession } from "@/lib/session";
import type {
  GamePlayerState,
  Participant,
  ParticipantStatus,
  PublicLobbySnapshot,
} from "@gameon/types";

export type ProfileChanges = Pick<
  Participant,
  "firstName" | "department" | "language" | "avatar"
> & {
  /** Left out when unchanged, null to remove the selfie. */
  photoData?: string | null;
};

/** Live state for one phone. `joined` is null until the saved session has been checked. */
export function usePlayerRoom(code: string) {
  const [joined, setJoined] = useState<boolean | null>(null);
  const [participant, setParticipant] = useState<Participant | null>(null);
  const [eventTitle, setEventTitle] = useState("");
  const [game, setGame] = useState<GamePlayerState | null>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const token = playerSession.token(code);
    setJoined(!!token);
    if (!token) return;
    let socket: Socket | undefined;
    let active = true;
    const headers = { "x-session-token": token };
    const loadGame = () =>
      request<GamePlayerState>(`/games/${code}/player`, { headers });
    const update = (profile: Participant) => {
      setParticipant(profile);
      playerSession.save(code, profile);
    };
    async function connect() {
      const saved = playerSession.profile(code);
      if (saved) setParticipant(saved);
      try {
        const [session, room, state] = await Promise.all([
          request<{ participant: Participant }>(`/events/${code}/reconnect`, {
            method: "POST",
            body: JSON.stringify({ token }),
          }),
          request<PublicLobbySnapshot>(`/events/${code}`),
          loadGame(),
        ]);
        if (!active) return;
        update(session.participant);
        setEventTitle(room.title);
        setGame(state);
        socket = io(SOCKET, {
          transports: ["websocket", "polling"],
          auth: { roomCode: code, role: "player", token },
        });
        socket.on("connect", () => {
          setLive(true);
          void loadGame().then(setGame, () => undefined);
        });
        socket.on("disconnect", () => setLive(false));
        socket.on("participant:profile", update);
        socket.on("participant:status", (status: ParticipantStatus) =>
          setParticipant((profile) => profile && { ...profile, status }),
        );
        socket.on("game:player-state", setGame);
      } catch {
        if (active) setLive(false);
      }
    }
    void connect();
    return () => {
      active = false;
      socket?.disconnect();
    };
  }, [code]);

  /** Resolves to false if the server refused or could not be reached. */
  async function send(path: "player-input" | "audience-vote", body: unknown) {
    try {
      await request(`/games/${code}/${path}`, {
        method: "POST",
        headers: { "x-session-token": playerSession.token(code) ?? "" },
        body: JSON.stringify(body),
      });
      return true;
    } catch {
      return false;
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
