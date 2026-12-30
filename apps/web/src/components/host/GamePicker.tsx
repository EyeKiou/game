import { Clock, Plus, Users } from "lucide-react";
import { GameArt } from "@/components/games/GameArt";
import { Badge, Card } from "@/components/ui";
import type { Send } from "@/hooks/useHostRoom";
import { cx } from "@/lib/cx";
import { playerRange } from "@/lib/games";
import type { GameModuleMetadata, QueuedGame } from "@gameon/types";

export function GamePicker({
  catalog,
  queue,
  send,
}: {
  catalog: GameModuleMetadata[];
  queue: QueuedGame[];
  send: Send;
}) {
  return (
    <Card
      title="Choose your games"
      hint="Tap a game to add it. Tap again to play it twice."
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {catalog.map((item) => (
          <GameTile
            key={item.id}
            game={item}
            added={queue.filter((queued) => queued.id === item.id).length}
            onAdd={() => void send("queue", { gameId: item.id })}
          />
        ))}
      </div>
    </Card>
  );
}

function GameTile({
  game,
  added,
  onAdd,
}: {
  game: GameModuleMetadata;
  added: number;
  onAdd: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onAdd}
      className={cx(
        "group grid grid-cols-[6.5rem_1fr] overflow-hidden rounded-2xl bg-navy text-left ring-1 transition duration-200 hover:-translate-y-0.5 hover:shadow-glow sm:grid-cols-1 sm:content-start motion-reduce:hover:translate-y-0",
        added ? "ring-2 ring-cyan/70" : "ring-line hover:ring-brand/60",
      )}
    >
      <span className="relative block h-full overflow-hidden sm:h-auto">
        <span className="block h-full transition duration-300 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100">
          <GameArt gameId={game.id} cover={game.cover} size="cover" />
        </span>
        <span
          aria-hidden
          className="absolute inset-x-0 bottom-0 hidden h-1/3 bg-gradient-to-t from-navy to-transparent sm:block"
        />
      </span>
      <span className="grid min-w-0 gap-1 p-4">
        <span className="flex min-h-7 items-center justify-between gap-2">
          <b className="font-display text-lg leading-tight">{game.title.en}</b>
          {added ? (
            <Badge tone="success">
              {added > 1 ? `Added ×${added}` : "Added"}
            </Badge>
          ) : (
            <Plus
              size={20}
              className="shrink-0 text-muted transition group-hover:text-white"
              aria-hidden
            />
          )}
        </span>
        <span className="text-sm text-muted">{game.description.en}</span>
        <span className="mt-2 flex flex-wrap gap-2 text-xs font-semibold text-muted">
          <span className="flex items-center gap-1.5 rounded-full bg-white/5 px-2 py-1">
            <Users size={14} aria-hidden /> {playerRange(game)}
          </span>
          <span className="flex items-center gap-1.5 rounded-full bg-white/5 px-2 py-1">
            <Clock size={14} aria-hidden />{" "}
            {game.defaultDurationSec
              ? `${game.defaultDurationSec} sec`
              : "No time limit"}
          </span>
        </span>
      </span>
    </button>
  );
}
