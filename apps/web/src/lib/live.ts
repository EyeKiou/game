import { RealtimeClient } from "@supabase/realtime-js";
import { ApiError, request } from "./api";

type Update = { version: number; dueInMs: number | null };
type Options<T> = {
  code: string;
  role: "tv" | "host" | "player";
  headers?: Record<string, string>;
  onUpdate: (update: T) => void;
  /** True while the server can be reached. */
  onOnline: (online: boolean) => void;
  /** The room is gone or this session is not allowed in. Nothing more will come. */
  onRefused: (error: ApiError) => void;
};

/** With signals, polling only covers a lost one. Without them it is what keeps screens live. */
const SIGNAL_POLL = 15_000;
const POLL = { tv: 1000, host: 1000, player: 1500 };
/** A burst of changes becomes one request. Many phones share the server, so they wait longer. */
const GAP = { tv: 150, host: 150, player: 400 };

let realtime: RealtimeClient | undefined;
function signals() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return undefined;
  realtime ??= new RealtimeClient(
    `${url.replace(/^http/, "ws").replace(/\/$/, "")}/realtime/v1`,
    { params: { apikey: key } },
  );
  return realtime;
}

/** Keeps one screen up to date with its room until `stop` is called. */
export function watchRoom<T extends Update>(options: Options<T>) {
  const { code, role, headers, onUpdate, onOnline, onRefused } = options;
  let stopped = false;
  let loading = false;
  let again = false;
  let wanted = 0;
  let shown = -1;
  let signalled = false;
  let lastLoad = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const wait = (ms: number) => {
    clearTimeout(timer);
    if (!stopped) timer = setTimeout(() => void load(), ms);
  };
  async function load() {
    if (stopped) return;
    if (loading) {
      again = true;
      return;
    }
    loading = true;
    again = false;
    lastLoad = Date.now();
    let next = signalled ? SIGNAL_POLL : POLL[role];
    try {
      const known = wanted > shown ? `?v=${wanted}` : "";
      const update = await request<T>(`/live/${code}/${role}${known}`, {
        headers,
      });
      if (stopped) return;
      // Answers can overtake each other; an older one must not undo a newer one.
      if (update.version >= shown) {
        shown = update.version;
        onUpdate(update);
      }
      onOnline(true);
      // Someone has to ask for the end of a round. Phones spread out behind the TV and host.
      if (update.dueInMs !== null)
        next = Math.min(
          next,
          update.dueInMs + (role === "player" ? 300 + Math.random() * 900 : 30),
        );
    } catch (error) {
      if (stopped) return;
      if (error instanceof ApiError && [401, 404].includes(error.status)) {
        stop();
        onRefused(error);
        return;
      }
      onOnline(false);
      next = 2000 + Math.random() * 1000;
    } finally {
      loading = false;
    }
    wait(again ? GAP[role] : next);
  }
  /** Asks for the newest state now, or in a moment if it was only just asked for. */
  const refresh = () => {
    if (loading) again = true;
    else wait(Math.max(0, lastLoad + GAP[role] - Date.now()));
  };

  const client = signals();
  const topics = [`room:${code}`];
  // Joins, answers and votes only show on the TV and for the host.
  if (role !== "player") topics.push(`room:${code}:screens`);
  const joined = new Set<string>();
  const channels = topics.map((topic) =>
    client
      ?.channel(topic)
      .on("broadcast", { event: "changed" }, ({ payload }) => {
        wanted = Math.max(wanted, Number(payload?.version) || 0);
        refresh();
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") joined.add(topic);
        else joined.delete(topic);
        signalled = joined.size === topics.length;
        // Anything may have changed while the line was down.
        refresh();
      }),
  );
  const wake = () => {
    if (document.visibilityState === "visible") refresh();
  };
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("online", wake);
  void load();

  function stop() {
    if (stopped) return;
    stopped = true;
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", wake);
    window.removeEventListener("online", wake);
    for (const channel of channels)
      if (channel) void client?.removeChannel(channel);
  }
  return { refresh, stop };
}
