import { OptionPicture } from "@/components/games/MultipleChoicePad";
import { Avatar } from "@/components/ui";
import type { copy, Lang } from "@/lib/i18n";
import type { GamePlayerState, Participant } from "@gameon/types";

export function ProfileBar({
  person,
  game,
  t,
}: {
  person: Participant;
  game: GamePlayerState | null;
  t: (typeof copy)[Lang];
}) {
  const employee = person.category === "EMPLOYEE";
  const detail = [person.department, game?.team?.name]
    .filter(Boolean)
    .join(" · ");
  return (
    <section className="flex items-center gap-3 rounded-2xl bg-panel p-3 ring-1 ring-white/[0.06]">
      <Avatar person={person} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{person.firstName}</p>
        <p className="flex min-w-0 items-center gap-1.5 text-sm text-muted">
          {game?.team?.image && (
            <span className="grid size-5 shrink-0 place-items-center overflow-hidden rounded-md text-sm">
              <OptionPicture image={game.team.image} className="size-full" />
            </span>
          )}
          <span className="truncate">
            {detail || (employee ? t.employee : t.guest)}
          </span>
        </p>
      </div>
      {employee && game && (
        <p className="rounded-xl bg-canvas px-3 py-2 text-right text-xs text-muted ring-1 ring-line">
          {/* Keyed by the score, so every change pops. */}
          <b
            key={game.personalScore}
            className="block animate-pop font-display text-2xl leading-none text-yellow tabular-nums motion-reduce:animate-none"
          >
            {game.personalScore}
          </b>
          {t.points}
        </p>
      )}
    </section>
  );
}
