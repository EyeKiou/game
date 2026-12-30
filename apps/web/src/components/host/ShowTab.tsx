import { Card } from "@/components/ui";
import type { Send } from "@/hooks/useHostRoom";
import type {
  GameHostState,
  GameModuleMetadata,
  Participant,
} from "@gameon/types";
import { ContestantsCard } from "./ContestantsCard";
import { PlayerRow } from "./PlayerRow";
import { MusicCard } from "./MusicCard";
import { GamePicker } from "./GamePicker";
import { PlaylistCard } from "./PlaylistCard";
import { RoundCard } from "./RoundCard";
import { TvCard } from "./TvCard";

type Props = {
  code: string;
  token: string;
  game: GameHostState;
  catalog: GameModuleMetadata[];
  people: Participant[];
  send: Send;
};

/** Left: only what the current step needs. Right: playlist and TV extras. */
export function ShowTab(props: Props) {
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="grid gap-5">
        <CurrentStep {...props} />
      </div>
      <aside className="grid gap-5">
        <PlaylistCard
          game={props.game}
          catalog={props.catalog}
          send={props.send}
        />
        {props.game.state !== "LOBBY" && (
          <TvCard game={props.game} send={props.send} />
        )}
        <MusicCard
          code={props.code}
          token={props.token}
          music={props.game.music}
          send={props.send}
        />
      </aside>
    </div>
  );
}

function CurrentStep({ game, catalog, people, send }: Props) {
  const current = game.currentGame;
  if (!current)
    return <GamePicker catalog={catalog} queue={game.queue} send={send} />;
  if (game.state === "GAME_INTRO" || game.state === "CONTESTANT_SELECTION")
    return (
      <ContestantsCard
        key={current.id}
        game={game}
        current={current}
        people={people}
        send={send}
      />
    );
  const onStage = people.filter((p) =>
    game.selectedPlayers.some((s) => s.id === p.id),
  );
  return (
    <>
      <RoundCard game={game} gameId={current.id} send={send} />
      <Card title="On stage">
        <ul className="grid gap-1">
          {onStage.map((p) => (
            <PlayerRow key={p.id} person={p} game={game} send={send} />
          ))}
        </ul>
      </Card>
    </>
  );
}
