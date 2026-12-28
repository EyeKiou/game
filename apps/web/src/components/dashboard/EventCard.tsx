import { CalendarDays, Gamepad2, MonitorPlay, Users, Wifi } from "lucide-react";
import type { ReactNode } from "react";
import { GameArt } from "@/components/games/GameArt";
import { ButtonLink, RoomCode } from "@/components/ui";
import {
  type DashboardEvent,
  detailLimit,
  formatDate,
  participantCount,
} from "@/lib/dashboard";
import { cx } from "@/lib/cx";
import { StatusBadge } from "./DashboardUI";

/** One event: its cover, state, people and the actions that open it. */
export function EventCard({
  event,
  featured,
  extraActions,
}: {
  event: DashboardEvent;
  /** Wider layout for the active event on the overview. */
  featured?: boolean;
  extraActions?: ReactNode;
}) {
  const current = event.game?.currentGame;
  return (
    <article
      className={cx(
        "group grid overflow-hidden rounded-2xl bg-panel ring-1 transition hover:ring-brand/40",
        event.status === "live" ? "ring-pink/40" : "ring-white/[0.06]",
        featured && "md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]",
      )}
    >
      <div className="relative aspect-[16/7] overflow-hidden bg-premium md:aspect-auto md:min-h-40">
        {current ? (
          <GameArt gameId={current.id} cover={current.cover} size="fill" />
        ) : (
          <span
            aria-hidden
            className="absolute inset-0 grid place-items-center font-display text-6xl font-bold text-white/15"
          >
            {event.title.slice(0, 1).toUpperCase()}
          </span>
        )}
        <span className="absolute top-3 left-3">
          <StatusBadge status={event.status} />
        </span>
      </div>
      <div className="grid content-start gap-4 p-5">
        <div className="grid min-w-0 gap-1">
          <h3 className="text-lg leading-snug">{event.title}</h3>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <span className="flex items-center gap-1.5">
              <CalendarDays size={14} aria-hidden />
              Created {formatDate(event.createdAt)}
            </span>
            <RoomCode code={event.roomCode} className="text-sm" />
          </p>
        </div>
        {event.snapshot ? (
          <dl className="flex flex-wrap gap-2 text-xs font-semibold text-muted">
            <Fact Icon={Users} label="Participants">
              {participantCount(event)}
            </Fact>
            <Fact Icon={Wifi} label="Online">
              {event.snapshot.counts.connected}
            </Fact>
            {current && (
              <Fact Icon={Gamepad2} label="Playing">
                {current.title.en}
              </Fact>
            )}
          </dl>
        ) : (
          <p className="text-xs text-muted">
            Live details load for your {detailLimit} newest events.
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <ButtonLink
            href={`/host/${event.roomCode}`}
            variant={event.status === "live" ? "primary" : "secondary"}
          >
            {event.status === "live" ? "Run show" : "Manage"}
          </ButtonLink>
          <ButtonLink
            href={`/tv/${event.roomCode}`}
            target="_blank"
            rel="noreferrer"
            variant="quiet"
          >
            <MonitorPlay size={16} aria-hidden />
            TV screen
            <span className="sr-only"> (opens in a new tab)</span>
          </ButtonLink>
          {extraActions}
        </div>
      </div>
    </article>
  );
}

function Fact({
  Icon,
  label,
  children,
}: {
  Icon: typeof Users;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-1.5 rounded-full bg-white/5 px-2.5 py-1">
      <Icon size={14} aria-hidden />
      <dt className="sr-only">{label}</dt>
      <dd className="tabular-nums">{children}</dd>
    </div>
  );
}
