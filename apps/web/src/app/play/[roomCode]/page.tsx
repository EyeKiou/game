"use client";
import { DoorOpen, Gamepad2, PartyPopper, User } from "lucide-react";
import { use, useEffect } from "react";
import { PollCard } from "@/components/play/PollCard";
import { ProfileBar } from "@/components/play/ProfileBar";
import { ProfileTab } from "@/components/play/ProfileTab";
import { RoomsTab } from "@/components/play/RoomsTab";
import { RoundCard } from "@/components/play/RoundCard";
import {
  ButtonLink,
  Card,
  LiveDot,
  NavBar,
  Notice,
  Page,
  RoomCode,
} from "@/components/ui";
import { useHashTab } from "@/hooks/useHashTab";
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
        <span
          role="status"
          className="flex items-center gap-2 rounded-full bg-panel px-3 py-1 text-xs font-semibold text-muted ring-1 ring-line"
        >
          <LiveDot on={live} />
          {live ? t.connected : t.disconnected}
        </span>
      }
    >
      {/* Hidden, not removed, so half-typed answers and edits survive a tab change. */}
      <div hidden={tab !== "game"}>
        <div className="grid gap-5">
          {participant && <ProfileBar person={participant} game={game} t={t} />}
          {participant?.status === "PENDING" && (
            <Notice title={t.pending}>{t.pendingHint}</Notice>
          )}
          {game?.status === "ELIMINATED" && <Notice title={t.eliminated} />}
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
              onVote={(choice) => send("audience-vote", { choice })}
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
