import { Clock, Languages, Users } from "lucide-react";
import { GameArt } from "@/components/games/GameArt";
import { GameIcon } from "@/components/games/GameIcon";
import { Badge } from "@/components/ui";
import { cx } from "@/lib/cx";
import { playerRange } from "@/lib/games";
import type { GameModuleMetadata } from "@gameon/types";

export const typeLabels: Record<GameModuleMetadata["type"], string> = {
  digital: "Digital",
  physical: "Physical",
  hybrid: "Hybrid",
};

const languageLabels: Record<
  GameModuleMetadata["languageCompatibility"],
  string
> = {
  all: "Any language",
  same_language_only: "One language per round",
  parallel_bilingual: "English and Greek together",
};

/** Duel, group or everyone, from the game's own player limits. */
export function gameFormat({ minPlayers, maxPlayers }: GameModuleMetadata) {
  if (maxPlayers > 12) return "everyone";
  if (maxPlayers <= 2 && minPlayers <= 2) return "duel";
  return "group";
}

export const formatLabels = {
  duel: "Solo and duels",
  group: "Small groups",
  everyone: "Whole room",
};

const minutes = new Intl.NumberFormat("en", {
  style: "unit",
  unit: "minute",
});
const seconds = new Intl.NumberFormat("en", {
  style: "unit",
  unit: "second",
});
const formatTime = (sec: number) =>
  sec >= 60 && sec % 60 === 0
    ? minutes.format(sec / 60)
    : seconds.format(sec);

export function GameCard({
  game,
  compact,
}: {
  game: GameModuleMetadata;
  compact?: boolean;
}) {
  return (
    <article className="group grid content-start overflow-hidden rounded-2xl bg-navy ring-1 ring-line transition duration-200 hover:-translate-y-0.5 hover:shadow-glow hover:ring-brand/50 motion-reduce:hover:translate-y-0">
      <div className="relative aspect-video overflow-hidden">
        <span className="absolute inset-0 transition duration-300 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100">
          <GameArt gameId={game.id} size="fill" />
        </span>
        <span
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-navy to-transparent"
        />
        <span className="absolute top-3 left-3 flex gap-1.5">
          <Badge tone="neutral">{typeLabels[game.type]}</Badge>
        </span>
      </div>
      <div className={cx("grid gap-2 p-4", !compact && "sm:p-5")}>
        <div className="flex items-center gap-3">
          <GameIcon gameId={game.id} />
          <h3 className="min-w-0 text-lg leading-tight">{game.title.en}</h3>
        </div>
        {!compact && (
          <p className="text-sm text-muted">{game.description.en}</p>
        )}
        <ul className="mt-1 flex flex-wrap gap-2 text-xs font-semibold text-muted">
          <li className="flex items-center gap-1.5 rounded-full bg-white/5 px-2 py-1">
            <Users size={14} aria-hidden />
            {playerRange(game)}
          </li>
          <li className="flex items-center gap-1.5 rounded-full bg-white/5 px-2 py-1">
            <Clock size={14} aria-hidden />
            {formatTime(game.defaultDurationSec)}
          </li>
          {!compact && (
            <li className="flex items-center gap-1.5 rounded-full bg-white/5 px-2 py-1">
              <Languages size={14} aria-hidden />
              {languageLabels[game.languageCompatibility]}
            </li>
          )}
        </ul>
      </div>
    </article>
  );
}
