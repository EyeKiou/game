"use client";
import {
  ArrowRight,
  CalendarDays,
  Radio,
  Trophy,
  UserPlus,
  Users,
  Wifi,
} from "lucide-react";
import Link from "next/link";
import { useDashboard } from "@/components/dashboard/DashboardProvider";
import {
  BarList,
  LoadingGrid,
  PageHeader,
  SectionHeader,
  StatCard,
} from "@/components/dashboard/DashboardUI";
import { EventCard } from "@/components/dashboard/EventCard";
import { GameCard } from "@/components/dashboard/GameCard";
import {
  Avatar,
  ButtonLink,
  Card,
  EmptyState,
  ErrorText,
  List,
  ListRow,
} from "@/components/ui";
import { formatTime, participantCount } from "@/lib/dashboard";

const linkClass =
  "inline-flex items-center gap-1 text-sm font-semibold text-brand-soft hover:text-white";

export default function DashboardHome() {
  const { data, catalog, error } = useDashboard();
  if (!data)
    return (
      <>
        <PageHeader eyebrow="Dashboard" title="Welcome back" />
        <ErrorText>{error}</ErrorText>
        {!error && <LoadingGrid />}
      </>
    );

  const { events } = data;
  const live = events.filter((e) => e.status === "live");
  const online = events.reduce(
    (sum, e) => sum + (e.snapshot?.counts.connected ?? 0),
    0,
  );
  const participants = events.reduce((sum, e) => sum + participantCount(e), 0);
  // The event to act on now: a running show, then one with people waiting, then the newest.
  const active =
    live[0] ?? events.find((e) => e.status === "open") ?? events[0];
  const leaderboard = active?.game?.leaderboard.slice(0, 5) ?? [];
  const recentJoins = events
    .flatMap((e) =>
      (e.snapshot?.participants ?? []).map((p) => ({ ...p, event: e.title })),
    )
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 6);

  return (
    <>
      <PageHeader
        eyebrow="Dashboard"
        title="Welcome back"
        description={
          live.length
            ? `${live.length} show${live.length > 1 ? "s are" : " is"} live right now.`
            : "Plan your next show, then run it from the host screen."
        }
        actions={
          <ButtonLink href="/dashboard/events/new" variant="primary">
            Create event
          </ButtonLink>
        }
      />
      <ErrorText>{error}</ErrorText>

      <section
        aria-label="Key numbers"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard label="Events" value={events.length} Icon={CalendarDays} />
        <StatCard
          label="Live now"
          value={live.length}
          Icon={Radio}
          tone="pink"
        />
        <StatCard
          label="Players online"
          value={online}
          Icon={Wifi}
          tone="cyan"
        />
        <StatCard
          label="Participants"
          value={participants}
          detail="Across all events"
          Icon={Users}
          tone="yellow"
        />
      </section>

      {active ? (
        <section className="grid gap-3">
          <SectionHeader
            title={active.status === "live" ? "Live now" : "Up next"}
          />
          <EventCard event={active} featured />
        </section>
      ) : (
        <Card className="justify-items-start bg-premium ring-brand/30">
          <h2 className="text-2xl">Create your first event</h2>
          <p className="text-muted">
            Name it, pick your games, and guests join by scanning a QR code.
          </p>
          <ButtonLink href="/dashboard/events/new" variant="primary">
            Create event
          </ButtonLink>
        </Card>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="grid gap-3">
          <SectionHeader
            title="Your events"
            action={
              <Link href="/dashboard/events" className={linkClass}>
                All events <ArrowRight size={14} aria-hidden />
              </Link>
            }
          />
          {events.length > 1 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {events
                .filter((e) => e !== active)
                .slice(0, 4)
                .map((e) => (
                  <EventCard key={e.roomCode} event={e} />
                ))}
            </div>
          ) : (
            <EmptyState>Your other events will appear here.</EmptyState>
          )}
        </section>

        <div className="grid gap-6">
          {leaderboard.length > 0 && active && (
            <Card
              title="Leaderboard"
              hint={active.title}
              action={<Trophy size={20} className="text-yellow" aria-hidden />}
            >
              <ol className="grid gap-2">
                {leaderboard.map((row, i) => (
                  <li
                    key={row.id}
                    className="flex items-center gap-3 rounded-xl bg-canvas px-3 py-2 text-sm font-semibold"
                  >
                    <span
                      className={
                        i === 0
                          ? "grid size-7 place-items-center rounded-full bg-yellow font-display text-canvas"
                          : "grid size-7 place-items-center rounded-full bg-raised font-display text-muted"
                      }
                    >
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{row.firstName}</span>
                    <span className="font-display tabular-nums">
                      {row.score}
                    </span>
                  </li>
                ))}
              </ol>
            </Card>
          )}

          <Card
            title="Recent activity"
            action={<UserPlus size={20} className="text-muted" aria-hidden />}
          >
            {recentJoins.length ? (
              <List>
                {recentJoins.map((p) => (
                  <ListRow
                    key={`${p.event}-${p.id}`}
                    leading={<Avatar person={p} />}
                    title={`${p.firstName} joined`}
                    meta={`${p.event} · ${formatTime(p.createdAt)}`}
                  />
                ))}
              </List>
            ) : (
              <EmptyState>New players show up here as they join.</EmptyState>
            )}
          </Card>

          {events.some((e) => participantCount(e) > 0) && (
            <Card
              title="Participants per event"
              action={
                <Link href="/dashboard/analytics" className={linkClass}>
                  Analytics <ArrowRight size={14} aria-hidden />
                </Link>
              }
            >
              <BarList
                unit="people"
                rows={events
                  .filter((e) => e.snapshot)
                  .slice(0, 5)
                  .map((e) => ({
                    id: e.roomCode,
                    label: e.title,
                    value: participantCount(e),
                  }))}
              />
            </Card>
          )}
        </div>
      </div>

      {catalog.length > 0 && (
        <section className="grid gap-3">
          <SectionHeader
            title="Game library"
            action={
              <Link href="/dashboard/games" className={linkClass}>
                All {catalog.length} games <ArrowRight size={14} aria-hidden />
              </Link>
            }
          />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {catalog.slice(0, 4).map((game) => (
              <GameCard key={game.id} game={game} compact />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
