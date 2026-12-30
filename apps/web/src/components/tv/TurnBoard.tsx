import { cx } from "@/lib/cx";
import type { WordTurnView } from "@gameon/types";

/** Describe the Word on the TV: who describes, who comes next and the words so far. Never the secret word. */
export function TurnBoard({ turn }: { turn: WordTurnView }) {
  const { ended, next } = turn;
  return (
    <div className="grid gap-[1.6vw]">
      <div className="text-center">
        <p className="text-tv-sm text-muted">
          Turn · Σειρά {turn.number}/{turn.total}
        </p>
        {ended ? (
          <p className="text-tv-md font-display font-bold">
            {next
              ? `Next · Μετά: ${[next.giverName, next.sideName].filter(Boolean).join(", ")}`
              : "That was the last turn! · Τέλος!"}
          </p>
        ) : (
          <p className="text-tv-md font-display font-bold">
            <span className="text-cyan">{turn.giverName}</span> describes ·
            περιγράφει
          </p>
        )}
      </div>
      <ul className="flex flex-wrap justify-center gap-[1.2vw]">
        {turn.sides.map((side) => {
          const active = side.id === turn.sideId && !ended;
          return (
            <li
              key={side.id}
              className={cx(
                "flex items-center gap-[1.2vw] rounded-2xl bg-panel px-[1.6vw] py-3 text-tv-sm font-semibold ring-1",
                active ? "ring-4 ring-cyan" : "ring-line",
              )}
            >
              {side.name ?? "Words · Λέξεις"}
              <b
                key={side.words}
                className="animate-pop font-display text-tv-lg leading-none tabular-nums motion-reduce:animate-none"
              >
                {side.words}
              </b>
              <span className="sr-only"> words</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
