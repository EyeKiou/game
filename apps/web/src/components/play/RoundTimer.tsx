import { Pause } from "lucide-react";
import { useState } from "react";
import { cx } from "@/lib/cx";

/**
 * The round's countdown as a number and a draining bar. It stays pinned to the top of
 * the screen while the player scrolls to the answers, and turns pink for the last 5 seconds.
 * The full length is the most seconds seen, since the phone is not told the duration.
 */
export function RoundTimer({
  seconds,
  paused,
  pausedLabel,
  label,
}: {
  seconds: number;
  paused: boolean;
  pausedLabel: string;
  label: string;
}) {
  const [total, setTotal] = useState(seconds);
  if (seconds > total) setTotal(seconds);
  const urgent = seconds <= 5 && !paused;
  const share = total ? Math.min(1, seconds / total) : 0;
  return (
    <div
      className={cx(
        "sticky top-0 z-10 -mx-5 -mt-5 grid gap-2 rounded-t-2xl px-5 pt-4 pb-3 backdrop-blur sm:-mx-6 sm:-mt-6 sm:px-6",
        urgent ? "bg-pink/15" : "bg-panel/95",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-muted">{label}</span>
        <span
          role="timer"
          aria-live={urgent ? "polite" : "off"}
          className={cx(
            "flex items-center gap-1.5 font-display text-3xl font-bold tabular-nums",
            urgent ? "text-pink" : "text-white",
            urgent && "animate-tick motion-reduce:animate-none",
          )}
        >
          {paused && (
            <>
              <Pause size={18} aria-hidden />
              <span className="sr-only">{pausedLabel}</span>
            </>
          )}
          {seconds}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-canvas" aria-hidden>
        <div
          className={cx(
            "h-full origin-left rounded-full transition-transform duration-500 ease-linear motion-reduce:transition-none",
            urgent ? "bg-pink" : "bg-signature",
          )}
          style={{ transform: `scaleX(${share})` }}
        />
      </div>
    </div>
  );
}
