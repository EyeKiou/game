import { cx } from "@/lib/cx";
import { gameRules } from "@/lib/gameRules";
import type { Language } from "@gameon/types";
import { GameArt } from "./GameArt";

/** How to play, shown before the round: one language on a phone, both on the TV. */
export function GameBrief({
  gameId,
  cover,
  langs,
  size,
}: {
  gameId: string;
  cover?: string;
  langs: Language[];
  size: "phone" | "tv";
}) {
  const rules = gameRules[gameId];
  const [first = "en", second] = langs;
  const tv = size === "tv";
  return (
    <div
      data-brief
      className={cx(
        "grid items-center",
        tv ? "my-auto gap-[3vw] md:grid-cols-[2fr_3fr]" : "gap-5",
      )}
    >
      <GameArt gameId={gameId} cover={cover} size="wide" />
      <ol className={cx("grid", tv ? "gap-[1.6vw] text-tv-md" : "gap-4")}>
        {rules?.[first].map((rule, i) => (
          <li key={rule} className={cx("flex", tv ? "gap-[1.4vw]" : "gap-3")}>
            <span
              aria-hidden
              className="grid size-[1.75em] shrink-0 place-items-center rounded-full bg-brand font-display font-bold"
            >
              {i + 1}
            </span>
            <span className="pt-[0.1em]">
              {rule}
              {second && (
                <span className="mt-1 block text-tv-sm text-muted">
                  {rules[second][i]}
                </span>
              )}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
