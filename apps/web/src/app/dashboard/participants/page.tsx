"use client";
import { Search } from "lucide-react";
import { useState } from "react";
import { useDashboard } from "@/components/dashboard/DashboardProvider";
import { LoadingGrid, PageHeader } from "@/components/dashboard/DashboardUI";
import { defaultEvent, EventPicker } from "@/components/dashboard/EventPicker";
import {
  Avatar,
  Badge,
  ButtonLink,
  Card,
  EmptyState,
  ErrorText,
  Input,
  LiveDot,
} from "@/components/ui";
import { formatTime } from "@/lib/dashboard";

export default function ParticipantsPage() {
  const { data, error } = useDashboard();
  const [picked, setPicked] = useState("");
  const [query, setQuery] = useState("");

  const events = data?.events.filter((e) => e.snapshot) ?? [];
  const code = picked || defaultEvent(events);
  const event = events.find((e) => e.roomCode === code);
  const scores = new Map(
    event?.game?.leaderboard.map((row) => [row.id, row.score]) ?? [],
  );
  const words = query.trim().toLowerCase();
  const people = (event?.snapshot?.participants ?? []).filter(
    (p) =>
      !words ||
      p.firstName.toLowerCase().includes(words) ||
      p.department.toLowerCase().includes(words),
  );

  return (
    <>
      <PageHeader
        eyebrow="Participants"
        title="Who is playing"
        description="Everyone who joined an event. Approve, remove or score players from the host screen."
        actions={
          event && (
            <ButtonLink href={`/host/${event.roomCode}`}>
              Manage players
            </ButtonLink>
          )
        }
      />
      <ErrorText>{error}</ErrorText>
      {!data ? (
        !error && <LoadingGrid />
      ) : events.length === 0 ? (
        <EmptyState>
          Create an event and its players will show up here.
        </EmptyState>
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-3">
            <EventPicker events={events} value={code} onChange={setPicked} />
            <label className="relative min-w-56 flex-1">
              <span className="sr-only">Search participants</span>
              <Search
                size={18}
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted"
              />
              <Input
                type="search"
                name="q"
                autoComplete="off"
                spellCheck={false}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name or department…"
                className="pl-11"
              />
            </label>
          </div>
          <Card
            title={`${event?.snapshot?.participants.length ?? 0} participants`}
            hint={`${event?.snapshot?.counts.connected ?? 0} online now`}
          >
            {people.length ? (
              <div className="-mx-5 overflow-x-auto sm:-mx-6">
                <table className="w-full min-w-[40rem] text-left text-sm">
                  <thead className="text-xs tracking-wide text-muted uppercase">
                    <tr className="border-b border-line">
                      <th
                        scope="col"
                        className="px-5 py-3 font-semibold sm:px-6"
                      >
                        Name
                      </th>
                      <th scope="col" className="px-3 py-3 font-semibold">
                        Type
                      </th>
                      <th scope="col" className="px-3 py-3 font-semibold">
                        Language
                      </th>
                      <th scope="col" className="px-3 py-3 font-semibold">
                        Status
                      </th>
                      <th scope="col" className="px-3 py-3 font-semibold">
                        Joined
                      </th>
                      <th
                        scope="col"
                        className="px-5 py-3 text-right font-semibold sm:px-6"
                      >
                        Score
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/60">
                    {people.map((p) => (
                      <tr
                        key={p.id}
                        className="transition hover:bg-white/[0.03]"
                      >
                        <td className="px-5 py-3 sm:px-6">
                          <div className="flex items-center gap-3">
                            <Avatar person={p} />
                            <div className="min-w-0">
                              <p className="truncate font-semibold">
                                {p.firstName}
                              </p>
                              {p.department && (
                                <p className="truncate text-xs text-muted">
                                  {p.department}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <Badge
                            tone={
                              p.category === "EMPLOYEE" ? "brand" : "neutral"
                            }
                          >
                            {p.category === "EMPLOYEE" ? "Employee" : "Guest"}
                          </Badge>
                        </td>
                        <td className="px-3 py-3 text-muted">
                          {p.language === "el" ? "Greek" : "English"}
                        </td>
                        <td className="px-3 py-3">
                          <span className="flex items-center gap-2">
                            <LiveDot on={p.connected} />
                            {p.connected ? "Online" : "Offline"}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-muted">
                          {formatTime(p.createdAt)}
                        </td>
                        <td className="px-5 py-3 text-right font-display font-bold tabular-nums sm:px-6">
                          {scores.get(p.id) ?? "–"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState>
                {words
                  ? "Nobody matches this search."
                  : "Nobody has joined this event yet."}
              </EmptyState>
            )}
          </Card>
        </>
      )}
    </>
  );
}
