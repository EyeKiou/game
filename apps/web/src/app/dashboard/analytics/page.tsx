"use client";
import { CalendarDays, Languages, UserCheck, Users } from "lucide-react";
import { useDashboard } from "@/components/dashboard/DashboardProvider";
import {
  BarList,
  LoadingGrid,
  PageHeader,
  StatCard,
} from "@/components/dashboard/DashboardUI";
import { Card, EmptyState, ErrorText } from "@/components/ui";
import { detailLimit, participantCount } from "@/lib/dashboard";

const percentFormat = new Intl.NumberFormat("en-GB", { style: "percent" });
const monthFormat = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
});
const percent = (part: number, whole: number) =>
  percentFormat.format(whole ? part / whole : 0);

export default function AnalyticsPage() {
  const { data, error } = useDashboard();
  if (!data)
    return (
      <>
        <PageHeader eyebrow="Analytics" title="Event analytics" />
        <ErrorText>{error}</ErrorText>
        {!error && <LoadingGrid />}
      </>
    );

  const measured = data.events.filter((e) => e.snapshot);
  const people = measured.flatMap((e) => e.snapshot?.participants ?? []);
  const employees = people.filter((p) => p.category === "EMPLOYEE").length;
  const greek = people.filter((p) => p.language === "el").length;
  const average = measured.length
    ? (people.length / measured.length).toFixed(1)
    : "0";

  const byMonth = new Map<string, number>();
  for (const e of data.events) {
    const month = monthFormat.format(new Date(e.createdAt));
    byMonth.set(month, (byMonth.get(month) ?? 0) + 1);
  }
  const topPlayers = measured
    .flatMap((e) =>
      (e.game?.leaderboard ?? []).map((row) => ({ ...row, event: e.title })),
    )
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);

  return (
    <>
      <PageHeader
        eyebrow="Analytics"
        title="Event analytics"
        description={
          data.events.length > detailLimit
            ? `Figures cover your ${detailLimit} newest events.`
            : "Figures cover all of your events."
        }
      />
      <ErrorText>{error}</ErrorText>
      <section
        aria-label="Totals"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Events"
          value={data.events.length}
          Icon={CalendarDays}
        />
        <StatCard
          label="Participants"
          value={people.length}
          detail={`${average} per event on average`}
          Icon={Users}
          tone="cyan"
        />
        <StatCard
          label="Employees"
          value={percent(employees, people.length)}
          detail={`${employees} employees, ${people.length - employees} guests`}
          Icon={UserCheck}
          tone="pink"
        />
        <StatCard
          label="Playing in Greek"
          value={percent(greek, people.length)}
          detail={`${greek} Greek, ${people.length - greek} English`}
          Icon={Languages}
          tone="yellow"
        />
      </section>
      {people.length === 0 ? (
        <EmptyState>
          Analytics fill in once players join your events.
        </EmptyState>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <Card title="Participants per event">
            <BarList
              unit="people"
              rows={measured.map((e) => ({
                id: e.roomCode,
                label: e.title,
                value: participantCount(e),
              }))}
            />
          </Card>
          <Card title="Top scores" hint="Highest scores across your events.">
            {topPlayers.length ? (
              <ol className="grid gap-2">
                {topPlayers.map((row, i) => (
                  <li
                    key={`${row.event}-${row.id}`}
                    className="flex items-center gap-3 rounded-xl bg-canvas px-3 py-2 text-sm"
                  >
                    <span className="w-5 font-display font-bold text-muted tabular-nums">
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <b className="block truncate">{row.firstName}</b>
                      <span className="block truncate text-xs text-muted">
                        {row.event}
                      </span>
                    </span>
                    <span className="font-display font-bold text-yellow tabular-nums">
                      {row.score}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState>No points scored yet.</EmptyState>
            )}
          </Card>
          <Card title="Events created per month">
            <BarList
              unit="events"
              rows={[...byMonth].map(([label, value]) => ({ label, value }))}
            />
          </Card>
        </div>
      )}
    </>
  );
}
