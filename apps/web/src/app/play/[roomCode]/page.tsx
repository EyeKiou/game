"use client";
import {
  DoorOpen,
  Gamepad2,
  PartyPopper,
  User,
  Volume2,
  VolumeX,
} from "lucide-react";
import { use, useEffect } from "react";
import { PollCard } from "@/components/play/PollCard";
import { ProfileBar } from "@/components/play/ProfileBar";
import { ProfileTab } from "@/components/play/ProfileTab";
import { RoomsTab } from "@/components/play/RoomsTab";
import { RoundCard } from "@/components/play/RoundCard";
import { StatusBanner } from "@/components/play/StatusBanner";
import {
  Button,
  ButtonLink,
  Card,
  LiveDot,
  NavBar,
  Page,
  RoomCode,
} from "@/components/ui";
import { useHashTab } from "@/hooks/useHashTab";
import { useRoundMusic } from "@/hooks/useRoundMusic";
import { useSecondsLeft } from "@/hooks/useSecondsLeft";
import { usePlayerRoom } from "@/hooks/usePlayerRoom";
import { copy } from "@/lib/i18n";

const tabs = ["game", "profile", "rooms"] as const;

export default function PlayPage({
  params,
}: {
  params: Promise<{ roomCode: string }>;
}) {
  const code = use(params).roomCode.toUpperCase();
  const { joined, participant, eventTitle, game, live, send, updateProfile } =
    usePlayerRoom(code);
  const lang = participant?.language ?? "en";
  const t = copy[lang];
  const tab = useHashTab(tabs);
  const paused = game?.timer.paused ?? false;
  const seconds = useSecondsLeft(game);
  const music = useRoundMusic(
    paused ? null : seconds,
    game?.moduleState.gameId,
  );

  // A round is timed, so bring everyone back to the game when it starts.
  const roundActive = game?.state === "ROUND_ACTIVE";
  useEffect(() => {
    if (roundActive) window.location.replace("#game");
  }, [roundActive]);

  if (joined === false)
    return (
      <Page width="phone">
        <Card>
          <h1 className="text-3xl">{t.noProfile}</h1>
          <ButtonLink variant="primary" size="lg" href={`/join?code=${code}`}>
            {t.join}
          </ButtonLink>
        </Card>
      </Page>
    );
  if (participant?.status === "REJECTED" || participant?.status === "KICKED")
    return (
      <Page width="phone">
        <Card>
          <h1 className="text-3xl">
            {participant.status === "REJECTED" ? t.rejected : t.kicked}
          </h1>
        </Card>
      </Page>
    );

  const view = game?.moduleState;
  const showPoll =
    game?.audienceVotingEnabled || !!game?.audienceResults.length;
  return (
    <Page
      width="phone"
      aside={
        <div className="flex items-center gap-2">
          <span
            role="status"
            className="flex items-center gap-2 rounded-full bg-panel px-3 py-1 text-xs font-semibold text-muted ring-1 ring-line"
          >
            <LiveDot on={live} />
            {live ? t.connected : t.disconnected}
          </span>
          <Button
            variant="quiet"
            aria-pressed={music.enabled}
            aria-label={music.enabled ? t.soundOn : t.soundOff}
            onClick={() =>
              music.enabled ? music.turnOff() : void music.turnOn()
            }
          >
            {music.enabled ? (
              <Volume2 size={18} aria-hidden />
            ) : (
              <VolumeX size={18} aria-hidden />
            )}
          </Button>
        </div>
      }
    >
      {/* Hidden, not removed, so half-typed answers and edits survive a tab change. */}
      <div hidden={tab !== "game"}>
        <div className="grid gap-5">
          {participant && <ProfileBar person={participant} game={game} t={t} />}
          {participant?.status === "PENDING" && (
            <StatusBanner tone="wait" title={t.pending}>
              {t.pendingHint}
            </StatusBanner>
          )}
          {game?.status === "ELIMINATED" && (
            <StatusBanner tone="out" title={t.eliminated} />
          )}
          {participant && game && view && game.state !== "LOBBY" ? (
            <RoundCard
              key={`${view.gameId}-${view.promptIndex}-${game.state}`}
              game={game}
              participantId={participant.id}
              lang={lang}
              onAnswer={(input) => send("player-input", { input })}
            />
          ) : (
            <Card className="justify-items-center gap-3 bg-premium py-12 text-center ring-brand/30">
              <span className="grid size-16 animate-pop place-items-center rounded-2xl bg-signature shadow-glow motion-reduce:animate-none">
                <PartyPopper size={30} aria-hidden />
              </span>
              <h1 className="text-4xl">{t.youreIn}</h1>
              {eventTitle && <p className="font-semibold">{eventTitle}</p>}
              <p className="flex items-center gap-2 text-sm text-muted">
                <LiveDot on={live} />
                {t.waiting}
              </p>
            </Card>
          )}
          {game && showPoll && (
            <PollCard
              key={String(game.audienceVotingEnabled)}
              code={code}
              selfId={participant?.id}
              game={game}
              t={t}
              onVote={async (choice) =>
                (await send("audience-vote", { choice })) === "accepted"
              }
            />
          )}
          <p className="text-center text-sm text-muted">
            {t.code} <RoomCode code={code} />
          </p>
        </div>
      </div>
      {participant && (
        <div hidden={tab !== "profile"}>
          <ProfileTab
            person={participant}
            game={game}
            t={t}
            onSave={updateProfile}
          />
        </div>
      )}
      {tab === "rooms" && <RoomsTab code={code} title={eventTitle} t={t} />}
      <NavBar
        label={t.navigation}
        links={[
          {
            href: "#game",
            label: t.navGame,
            Icon: Gamepad2,
            current: tab === "game",
          },
          {
            href: "#profile",
            label: t.navProfile,
            Icon: User,
            current: tab === "profile",
          },
          {
            href: "#rooms",
            label: t.navRooms,
            Icon: DoorOpen,
            current: tab === "rooms",
          },
        ]}
      />
    </Page>
  );
}
