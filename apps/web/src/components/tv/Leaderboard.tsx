import { cx } from "@/lib/cx";
import type { GamePublicState } from "@gameon/types";

/** Thousands separators, so 1,200 reads at a glance from the back of the room. */
export const formatScore = (score: number) => score.toLocaleString("en-GB");

export function Leaderboard({
  rows,
  limit,
}: {
  rows: GamePublicState["leaderboard"];
  limit: number;
}) {
  return (
    <section className="grid gap-4">
      <h2 className="text-tv-md">Leaderboard · Κατάταξη</h2>
      <ol className="grid gap-2 text-tv-sm">
        {rows.slice(0, limit).map((row, i) => (
          <li
            key={row.id}
            className={cx(
              "flex animate-rise items-center gap-5 rounded-2xl px-6 py-[0.7vw] font-semibold ring-1 motion-reduce:animate-none",
              i === 0 ? "bg-yellow/10 ring-yellow/40" : "bg-panel ring-line",
            )}
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <span
              className={cx(
                "grid size-[1.8em] shrink-0 place-items-center rounded-full font-display tabular-nums",
                i === 0 ? "bg-yellow text-canvas" : "bg-raised text-muted",
              )}
            >
              {i + 1}
            </span>
            <span className="min-w-0 flex-1 truncate">{row.firstName}</span>
            <span
              className={cx(
                "font-display font-bold tabular-nums",
                i === 0 && "text-yellow",
              )}
            >
              {formatScore(row.score)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
