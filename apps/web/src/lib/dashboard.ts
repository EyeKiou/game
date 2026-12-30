import type {
  GameHostState,
  GamePublicState,
  PublicLobbySnapshot,
} from "@gameon/types";
import { accountRequest, type HostRoom } from "./account";
import { request } from "./api";

/** Live details are read for the newest rooms only, so a long history stays cheap to open. */
export const detailLimit = 12;

export type EventStatus = "live" | "open" | "ready" | "completed" | "unknown";

/** One of the host's rooms, with its live state when the server could read it. */
export type DashboardEvent = HostRoom & {
  snapshot?: PublicLobbySnapshot;
  game?: GamePublicState;
  status: EventStatus;
};

export type DashboardData = { email: string; events: DashboardEvent[] };

/** Status from real state only: the show running, people waiting, or the final podium. */
export function eventStatus(
  snapshot?: PublicLobbySnapshot,
  game?: GamePublicState,
): EventStatus {
  if (!snapshot || !game) return "unknown";
  if (game.state === "FINAL_PODIUM") return "completed";
  if (game.state !== "LOBBY") return "live";
  return snapshot.counts.connected > 0 ? "open" : "ready";
}

export const statusLabels: Record<EventStatus, string> = {
  live: "Live",
  open: "Lobby open",
  ready: "Ready",
  completed: "Completed",
  unknown: "Unavailable",
};

export async function loadDashboard(): Promise<DashboardData> {
  const { email, rooms } = await accountRequest<{
    email: string;
    rooms: HostRoom[];
  }>("/accounts/rooms");
  const newestFirst = [...rooms].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  );
  const events = await Promise.all(
    newestFirst.map(async (room, i): Promise<DashboardEvent> => {
      if (i >= detailLimit) return { ...room, status: "unknown" };
      const [snapshot, game] = await Promise.all([
        request<PublicLobbySnapshot>(`/events/${room.roomCode}`).catch(
          () => undefined,
        ),
        // The public view leaves the scores out while the TV hides them.
        loadHostState(room.roomCode).catch(() => undefined),
      ]);
      return { ...room, snapshot, game, status: eventStatus(snapshot, game) };
    }),
  );
  return { email, events };
}

/** The host view of one room, for prizes. Uses the account's own access to that room. */
export async function loadHostState(roomCode: string) {
  const { hostToken } = await accountRequest<{ hostToken: string }>(
    `/accounts/rooms/${roomCode}`,
  );
  return request<GameHostState>(`/games/${roomCode}/host`, {
    headers: { "x-host-token": hostToken },
  });
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

export const participantCount = (event: DashboardEvent) =>
  event.snapshot?.participants.length ?? 0;
