import { useEffect, useState } from "react";
import type { GamePublicState } from "@gameon/types";

/**
 * Seconds left in the round, or null when no round is being played.
 * The server keeps the old deadline after a round ends early, so state matters.
 */
export function useSecondsLeft(
  game?: Pick<GamePublicState, "state" | "timer"> | null,
): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);
  if (game?.state !== "ROUND_ACTIVE") return null;
  const { endsAt, paused, remainingMs } = game.timer;
  if (endsAt) return Math.max(0, Math.ceil((Date.parse(endsAt) - now) / 1000));
  return paused ? Math.ceil(remainingMs / 1000) : null;
}
