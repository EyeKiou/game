import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { GameArt } from "@/components/games/GameArt";
import {
  Badge,
  Button,
  Card,
  Disclosure,
  EmptyState,
  useConfirm,
  List,
  ListRow,
} from "@/components/ui";
import type { Send } from "@/hooks/useHostRoom";
import type { GameHostState, GameModuleMetadata } from "@gameon/types";

export function PlaylistCard({
  game,
  catalog,
  send,
}: {
  game: GameHostState;
  catalog: GameModuleMetadata[];
  send: Send;
}) {
  const { confirm, dialog } = useConfirm();
  const ids = game.queue.map((item) => item.queueId);
  const playingId = game.currentGame ? ids[0] : undefined;
  function move(from: number, to: number) {
    const order = [...ids];
    order.splice(to, 0, ...order.splice(from, 1));
    void send("queue", { queueIds: order }, "PUT");
  }
  return (
    <Card title="Playlist" hint="Played from top to bottom.">
      {dialog}
      {ids.length === 0 ? (
        <EmptyState>Tap a game to add it here.</EmptyState>
      ) : (
        <List>
          {game.queue.map(({ queueId, id, title, cover }, i) => {
            const playing = queueId === playingId;
            const first = playingId ? 1 : 0;
            return (
              <ListRow
                key={queueId}
                title={title.en}
                leading={<GameArt gameId={id} cover={cover} size="sm" />}
                actions={
                  playing ? (
                    <div className="flex items-center">
                      <Badge tone="success">Now</Badge>
                      <Button
                        variant="quiet"
                        className="px-1.5"
                        aria-label={`Remove ${title.en}`}
                        onClick={async () => {
                          const next = game.queue[1]?.title.en;
                          if (
                            await confirm({
                              title: `Remove ${title.en}?`,
                              body: next
                                ? `The game stops now and ${next} starts next.`
                                : "The game stops now and the show returns to the lobby.",
                              confirmLabel: "Remove game",
                              danger: true,
                            })
                          )
                            void send(`queue/${queueId}`, undefined, "DELETE");
                        }}
                      >
                        <X size={18} aria-hidden />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex">
                      <Button
                        variant="quiet"
                        className="px-1.5"
                        aria-label={`Move ${title.en} up`}
                        disabled={i === first}
                        onClick={() => move(i, i - 1)}
                      >
                        <ArrowUp size={18} aria-hidden />
                      </Button>
                      <Button
                        variant="quiet"
                        className="px-1.5"
                        aria-label={`Move ${title.en} down`}
                        disabled={i === ids.length - 1}
                        onClick={() => move(i, i + 1)}
                      >
                        <ArrowDown size={18} aria-hidden />
                      </Button>
                      <Button
                        variant="quiet"
                        className="px-1.5"
                        aria-label={`Remove ${title.en}`}
                        onClick={() =>
                          void send(`queue/${queueId}`, undefined, "DELETE")
                        }
                      >
                        <X size={18} aria-hidden />
                      </Button>
                    </div>
                  )
                }
              />
            );
          })}
        </List>
      )}
      {/* Before the show the big game picker is on the left; once it runs, games are added here. */}
      {game.currentGame && (
        <div className="mt-4">
          <Disclosure label="Add games">
            <List>
              {catalog.map((item) => (
                <ListRow
                  key={item.id}
                  title={item.title.en}
                  leading={
                    <GameArt gameId={item.id} cover={item.cover} size="sm" />
                  }
                  actions={
                    <Button
                      variant="quiet"
                      className="px-1.5"
                      aria-label={`Add ${item.title.en}`}
                      onClick={() => void send("queue", { gameId: item.id })}
                    >
                      <Plus size={18} aria-hidden />
                    </Button>
                  }
                />
              ))}
            </List>
          </Disclosure>
        </div>
      )}
    </Card>
  );
}
