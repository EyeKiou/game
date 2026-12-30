"use client";
import {
  Bell,
  Check,
  Flag,
  Gift,
  Goal,
  type LucideIcon,
  Music,
  PartyPopper,
  Pause,
  Play,
  Plus,
  SkipForward,
  Square,
  Trophy,
  UserX,
} from "lucide-react";
import { memo, use, useEffect, useState } from "react";
import { GameBrief } from "@/components/games/GameBrief";
import { GameIcon } from "@/components/games/GameIcon";
import { ContestantBoard } from "@/components/tv/ContestantBoard";
import { Leaderboard } from "@/components/tv/Leaderboard";
import { PeopleWall } from "@/components/tv/PeopleWall";
import { Podium } from "@/components/tv/Podium";
import { TurnBoard } from "@/components/tv/TurnBoard";
import { TvHeader } from "@/components/tv/TvHeader";
import { TvLobby } from "@/components/tv/TvLobby";
import { TvStage } from "@/components/tv/TvStage";
import { ErrorText, Page, RoomCode } from "@/components/ui";
import { VoteResults } from "@/components/VoteResults";
import { usePicturesReady } from "@/hooks/usePicturesReady";
import { useSecondsLeft } from "@/hooks/useSecondsLeft";
import { useSpotlight, useTvRoom } from "@/hooks/useTvRoom";
import { useTvSound } from "@/hooks/useTvSound";
import { qrUrl } from "@/lib/api";
import { cx } from "@/lib/cx";
import { musicArtist, roundMusic } from "@/lib/roundMusic";
import { refereeStyle, stateLabels } from "@/lib/games";
import type { GamePublicState, PublicLobbySnapshot } from "@gameon/types";

export default function TvPage({
  params,
}: {
  params: Promise<{ roomCode: string }>;
}) {
  const code = use(params).roomCode.toUpperCase();
  const { snapshot, game, error, offline } = useTvRoom(code);
  // The server sends a bare "fanfare" with the winner; the celebration takes its place.
  const cue = game?.cue === "fanfare" ? null : (game?.cue ?? null);
  const seconds = useSecondsLeft(game);
  const sound = useTvSound(
    cue,
    game?.state === "FINAL_PODIUM",
    game?.timer.paused ? null : seconds,
    game?.currentGame?.id,
  );
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  if (!snapshot || !game)
    return (
      <Page width="wide">
        {error ? (
          <ErrorText>{error}</ErrorText>
        ) : (
          <p className="text-muted" role="status">
            Loading…
          </p>
        )}
      </Page>
    );

  const qr = snapshot.qrVisible ? qrUrl(`${origin}/join?code=${code}`) : null;
  const inLobby = game.state === "LOBBY";
  return (
    <main className="flex min-h-dvh flex-col gap-[2vw] bg-stage p-[2.5vw]">
      <TvHeader
        subtitle={
          inLobby
            ? `${snapshot.counts.connected} joined · συνδέθηκαν`
            : snapshot.title
        }
        offline={offline}
        sound={sound}
      >
        {!inLobby && (
          <>
            <span className="text-tv-sm text-muted">
              Join · Κωδικός <RoomCode code={code} />
            </span>
            {qr && (
              <img
                className="size-24 rounded-xl bg-white p-1.5 ring-4 ring-brand/40"
                src={qr}
                width={96}
                height={96}
                alt="Scan to join the room"
              />
            )}
          </>
        )}
      </TvHeader>
      <Scene snapshot={snapshot} game={game} qr={qr} />
      {cue && <Cue key={cue} cue={cue} />}
    </main>
  );
}

/**
 * A TV cannot scroll, so each moment of the show gets one scene.
 * Memoised: the page re-renders on every clock tick, the scene only when the room changes.
 */
const Scene = memo(function Scene({
  snapshot,
  game,
  qr,
}: {
  snapshot: PublicLobbySnapshot;
  game: GamePublicState;
  qr: string | null;
}) {
  const isLit = useSpotlight(game.spotlight);
  // Starts on the pictures during the intro, before TvStage is on screen.
  usePicturesReady(game.moduleState);
  const connected = snapshot.participants.filter((p) => p.connected);
  if (game.state === "LOBBY")
    return (
      <>
        <TvLobby snapshot={snapshot} qr={qr} />
        <PeopleWall people={connected} compact />
      </>
    );
  if (game.state === "FINAL_PODIUM")
    return <Podium rows={game.leaderboard} people={snapshot.participants} />;

  const playing = game.state === "ROUND_ACTIVE";
  const choosing =
    game.state === "GAME_INTRO" || game.state === "CONTESTANT_SELECTION";
  if (choosing) {
    const { active, candidateIds, winnerIds } = game.spotlight;
    // The rules stay up until the host picks, then the contestants take over.
    if (!active && game.currentGame)
      return (
        <>
          <GameTitle game={game} />
          <GameBrief
            gameId={game.currentGame.id}
            cover={game.currentGame.cover}
            langs={["en", "el"]}
            size="tv"
          />
        </>
      );
    const winnersFirst = (a: { id: string }, b: { id: string }) =>
      Number(winnerIds.includes(b.id)) - Number(winnerIds.includes(a.id));
    const candidates = connected
      .filter((p) => candidateIds.includes(p.id))
      .sort(winnersFirst);
    return (
      <>
        <GameTitle game={game} />
        <div className="my-auto grid gap-[3vw]">
          <p className="text-center text-tv-md">
            {game.currentGame?.description.en}
            <br />
            <span className="text-muted">
              {game.currentGame?.description.el}
            </span>
          </p>
          <PeopleWall people={candidates} isLit={isLit} />
        </div>
      </>
    );
  }
  // The audience predicts the winner while the vote is open, then sees the bars.
  if (game.audienceVotingEnabled && !playing)
    return (
      <section className="my-auto grid justify-items-center gap-[3vh] text-center">
        <p className="text-tv-sm font-semibold tracking-[0.3em] text-cyan uppercase">
          Audience vote · Ψήφος κοινού
        </p>
        <h1 className="text-tv-xl leading-none text-balance">
          <span className="text-signature">Who will win?</span>
        </h1>
        <p className="text-tv-md text-muted">
          Ποιος θα κερδίσει; Vote now on your phone.
        </p>
        <PeopleWall
          people={connected.filter((p) => p.category === "EMPLOYEE")}
          compact
        />
      </section>
    );
  if (game.audienceResults.length > 0 && !playing)
    return (
      <section className="mx-auto my-auto grid w-full max-w-[min(90vw,110rem)] gap-[2.5vh]">
        <div className="text-center">
          <p className="text-tv-sm font-semibold tracking-[0.3em] text-cyan uppercase">
            The audience predicts · Το κοινό προβλέπει
          </p>
          <h1 className="text-tv-lg text-balance">
            Who will win? · Ποιος θα κερδίσει;
          </h1>
        </div>
        <VoteResults
          results={game.audienceResults.slice(0, 8)}
          people={snapshot.participants}
          size="tv"
        />
      </section>
    );
  if (game.leaderboardVisible && !playing)
    return (
      <div className="my-auto">
        <Leaderboard rows={game.leaderboard} limit={8} />
      </div>
    );
  return (
    <>
      <GameTitle game={game} />
      <TvStage view={game.moduleState} />
      {refereeStyle(game.moduleState.gameId) ? (
        <ContestantBoard game={game} />
      ) : game.moduleState.turn ? (
        <TurnBoard turn={game.moduleState.turn} />
      ) : game.leaderboardVisible ? (
        <Leaderboard rows={game.leaderboard} limit={3} />
      ) : (
        playing &&
        game.selectedPlayers.length <= 8 && (
          <PeopleWall people={game.selectedPlayers} compact />
        )
      )}
    </>
  );
});

function GameTitle({ game }: { game: GamePublicState }) {
  const seconds = useSecondsLeft(game);
  const track = game.currentGame && roundMusic[game.currentGame.id];
  return (
    <div className="flex items-center justify-between gap-6">
      <div className="flex items-center gap-[1.2vw] text-tv-sm">
        {game.currentGame && (
          <GameIcon gameId={game.currentGame.id} size="tv" />
        )}
        <div>
          <h2 className="text-tv-md">
            {game.currentGame?.title.en} · {game.currentGame?.title.el}
          </h2>
          <p className="text-muted">
            {stateLabels[game.state].en} · {stateLabels[game.state].el}
          </p>
        </div>
      </div>
      {/* The music licence asks for a credit; before the round there is room for it. */}
      {game.state === "GAME_INTRO" && track && (
        <p className="text-right text-tv-sm text-muted">
          <Music className="mr-[0.4em] inline size-[1em]" aria-hidden />
          {track} · {musicArtist}
        </p>
      )}
      {seconds !== null && (
        <div className="text-right">
          <b
            key={seconds <= 5 ? seconds : "calm"}
            role="timer"
            aria-label={`${seconds} seconds left${game.timer.paused ? ", paused" : ""}`}
            className={cx(
              "inline-grid min-w-[1.6em] place-items-center rounded-[0.3em] px-[0.2em] font-display text-tv-xl leading-none tabular-nums ring-[0.04em]",
              seconds <= 5 && !game.timer.paused
                ? "animate-tick bg-pink/15 text-pink ring-pink/50 motion-reduce:animate-none"
                : "bg-panel/80 ring-line",
            )}
          >
            {seconds}
          </b>
          {game.timer.paused && (
            <p className="text-tv-sm text-muted">Paused · Παύση</p>
          )}
        </div>
      )}
    </div>
  );
}

/** The banner each host cue shows on the TV. Unknown cues show as the buzzer. */
const cueLooks: Array<[prefix: string, Icon: LucideIcon, label: string]> = [
  ["fanfare", PartyPopper, "Fanfare"],
  ["winner", Trophy, "We have a winner! · Έχουμε νικητή!"],
  ["gift", Gift, "The box is open! · Το κουτί άνοιξε!"],
  ["goal", Goal, "Goal! · Γκολ!"],
  ["flip", Check, "Landed it! · Στάθηκε!"],
  ["point", Plus, "Got one! · Άλλο ένα!"],
  ["out", UserX, "Out! · Εκτός!"],
  ["correct", Check, "Correct! · Σωστό!"],
  ["pause", Pause, "Paused · Παύση"],
  ["resume", Play, "Back in play · Συνεχίζουμε"],
  ["skip", SkipForward, "Game skipped · Επόμενο παιχνίδι"],
  ["stop", Square, "Game stopped · Τέλος παιχνιδιού"],
  ["round-end", Flag, "Round over · Τέλος γύρου"],
];

function Cue({ cue }: { cue: string }) {
  const [, Icon, label] = cueLooks.find(([prefix]) =>
    cue.startsWith(prefix),
  ) ?? ["", Bell, "Buzzer"];
  // These arrive while the contestants fill the bottom of the screen, so they show up top.
  const onTop = /^(winner|gift|goal|flip|point|out):/.test(cue);
  return (
    <div
      role="status"
      className={cx(
        "fixed flex animate-fade-out items-center gap-3 rounded-2xl bg-signature px-6 py-4 text-tv-sm font-bold shadow-glow",
        onTop ? "top-[2.5vw] left-[19vw]" : "right-8 bottom-8",
      )}
    >
      <Icon aria-hidden />
      {label}
    </div>
  );
}
