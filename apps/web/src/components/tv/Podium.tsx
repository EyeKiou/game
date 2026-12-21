import { Trophy } from "lucide-react";
import { Avatar } from "@/components/ui";
import { cx } from "@/lib/cx";
import type { GamePublicState, PublicParticipant } from "@gameon/types";
import { Confetti } from "./Confetti";
import { formatScore } from "./Leaderboard";

/** The winner's profile pops in under confetti, then the runners-up follow. */
export function Podium({
  rows,
  people,
}: {
  rows: GamePublicState["leaderboard"];
  people: PublicParticipant[];
}) {
  const [winner, ...others] = rows.slice(0, 3).map((row) => ({
    ...row,
    profile: people.find((person) => person.id === row.id),
  }));
  return (
    <section className="my-auto grid justify-items-center gap-[1.5vh] text-center">
      {winner?.profile ? (
        <div className="relative animate-pop rounded-[2rem] ring-8 ring-yellow motion-reduce:animate-none">
          <Avatar person={winner.profile} size="hero" />
          <span className="absolute -right-[4vh] -bottom-[3vh] grid size-[10vh] animate-trophy place-items-center rounded-full bg-yellow text-canvas ring-8 ring-canvas motion-reduce:animate-none">
            <Trophy className="size-3/5" aria-hidden />
          </span>
        </div>
      ) : (
        <Trophy
          className="size-[16vh] animate-trophy text-yellow motion-reduce:animate-none"
          aria-hidden
        />
      )}
      <h1
        className={cx(
          "max-w-[90vw] animate-pop truncate pt-[2vh] leading-[1.15] text-yellow motion-reduce:animate-none",
          (winner?.firstName.length ?? 0) > 14 ? "text-tv-lg" : "text-tv-xl",
        )}
      >
        {winner?.firstName ?? "Final podium"}
      </h1>
      {winner && (
        <div className="text-tv-md text-muted">
          <p className="tabular-nums">
            Winner · Νικητής · {formatScore(winner.score)}
          </p>
          {winner.profile?.department && (
            <p className="text-tv-sm">{winner.profile.department}</p>
          )}
        </div>
      )}
      <div className="flex animate-pop flex-wrap justify-center gap-4 text-tv-sm font-semibold [animation-delay:1.2s] motion-reduce:animate-none">
        {others.map((row, i) => (
          <span
            key={row.id}
            className="flex items-center gap-4 rounded-2xl bg-panel p-3 pr-6 tabular-nums"
          >
            {row.profile && <Avatar person={row.profile} size="md" />}
            {i + 2}. {row.firstName} · {formatScore(row.score)}
          </span>
        ))}
      </div>
      <Confetti />
    </section>
  );
}
