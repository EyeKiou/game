import { Trophy, UserX } from "lucide-react";
import { Avatar } from "@/components/ui";
import { cx } from "@/lib/cx";
import { countLabels } from "@/lib/games";
import { stageSides } from "@/lib/stageSides";
import type { GamePublicState } from "@gameon/types";
import { Confetti } from "./Confetti";

/** Who is still in, the goals and the winner, for games played in the room. */
export function ContestantBoard({ game }: { game: GamePublicState }) {
  const sides = stageSides(game);
  const { gameId, goalTarget = 1 } = game.moduleState;
  // A race is over at the first finish, so there is nothing to count.
  const counting = goalTarget > 1;
  const { unit, remaining } = countLabels(gameId);
  const decided = sides.some((side) => side.won);
  // A TV cannot scroll: a big group gets two steady rows, with icons instead of words.
  const crowded = sides.length > 5;
  return (
    <>
      {decided && <Confetti />}
      <ul
        className={cx(
          "gap-[1.2vw]",
          !crowded && "flex flex-wrap justify-center",
          crowded &&
            (sides.length === 6 ? "grid grid-cols-3" : "grid grid-cols-5"),
        )}
      >
        {sides.map((side) => (
          <li
            key={side.id}
            className={cx(
              "flex min-w-0 items-center gap-[1vw] rounded-2xl p-3 pr-[1.2vw] text-tv-sm font-semibold ring-1 transition duration-500",
              side.won
                ? "animate-pop bg-yellow text-canvas ring-yellow motion-reduce:animate-none"
                : "bg-panel ring-line",
              side.out && "opacity-45",
            )}
          >
            {side.person && <Avatar person={side.person} size="sm" />}
            <span
              className={cx("min-w-0 truncate", side.out && "line-through")}
            >
              {side.name}
            </span>
            {side.out && (
              <>
                {crowded && (
                  <UserX
                    className="ml-auto size-[1.2em] shrink-0 text-danger"
                    aria-hidden
                  />
                )}
                <span className={crowded ? "sr-only" : "text-danger"}>
                  Out · Εκτός
                </span>
              </>
            )}
            {counting && (
              <b className="font-display text-tv-lg leading-none tabular-nums">
                <span
                  key={side.goals}
                  className="inline-block animate-pop motion-reduce:animate-none"
                >
                  {remaining ? goalTarget - side.goals : side.goals}
                </span>
                <span
                  className={side.won ? "sr-only" : "text-tv-sm opacity-60"}
                >
                  {remaining ? " left" : `/${goalTarget}`}
                </span>
                <span className="sr-only"> {unit}</span>
              </b>
            )}
            {side.won && (
              <>
                <Trophy
                  className={cx("size-[1.4em] shrink-0", crowded && "ml-auto")}
                  aria-hidden
                />
                {/* The trophy takes the place of "/10", so the row never rewraps. */}
                <span className={crowded || counting ? "sr-only" : undefined}>
                  Winner · Νικητής
                </span>
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
