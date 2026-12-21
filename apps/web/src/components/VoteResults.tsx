import { Crown } from "lucide-react";
import { Avatar, type Person } from "@/components/ui";
import { cx } from "@/lib/cx";
import type { GamePublicState } from "@gameon/types";

/**
 * Audience votes as bars, most votes first. With `people`, a vote for a player
 * shows their photo or avatar. The TV size reads across a room.
 */
export function VoteResults({
  results,
  people = [],
  size = "phone",
}: {
  results: GamePublicState["audienceResults"];
  people?: Person[];
  size?: "phone" | "tv";
}) {
  const total = results.reduce((sum, row) => sum + row.votes, 0);
  const top = results[0]?.votes ?? 0;
  const tv = size === "tv";
  return (
    <ul className={cx("grid", tv ? "gap-[1.2vh]" : "gap-3")}>
      {results.map(({ choice, votes }, i) => {
        const person = people.find((p) => p.firstName === choice);
        const leading = votes === top;
        const share = total ? Math.round((votes / total) * 100) : 0;
        return (
          <li
            key={choice}
            className={cx(
              "relative flex animate-rise items-center overflow-hidden rounded-2xl bg-panel ring-1 motion-reduce:animate-none",
              leading ? "ring-yellow/50" : "ring-line",
              tv
                ? "gap-[1.2vw] p-[0.8vw] pr-[1.6vw] text-tv-sm"
                : "gap-3 p-2 pr-4",
            )}
            style={{ animationDelay: `${i * 90}ms` }}
          >
            {/* The bar grows in from the left, so the reveal reads as a race. */}
            <div
              aria-hidden
              className={cx(
                "absolute inset-y-0 left-0 origin-left animate-grow motion-reduce:animate-none",
                leading ? "bg-yellow/25" : "bg-brand/30",
              )}
              style={{
                width: `${share}%`,
                animationDelay: `${i * 90 + 150}ms`,
              }}
            />
            {person && (
              <span className="relative">
                <Avatar person={person} size={tv ? "md" : "sm"} />
              </span>
            )}
            <span className="relative min-w-0 flex-1 truncate font-semibold">
              {choice}
            </span>
            {leading && (
              <>
                <Crown
                  aria-hidden
                  className={cx(
                    "relative shrink-0 text-yellow",
                    tv ? "size-[1.2em]" : "size-5",
                  )}
                />
                <span className="sr-only">Most votes</span>
              </>
            )}
            <span className="relative shrink-0 text-right tabular-nums">
              <b className="font-display">{share}%</b>{" "}
              <span className="text-muted">
                ({votes} vote{votes === 1 ? "" : "s"})
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
