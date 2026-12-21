"use client";
import { Loader2, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useDashboard } from "@/components/dashboard/DashboardProvider";
import { LoadingGrid, PageHeader } from "@/components/dashboard/DashboardUI";
import { EventCard } from "@/components/dashboard/EventCard";
import {
  Button,
  ButtonLink,
  EmptyState,
  ErrorText,
  Input,
  Segmented,
  useConfirm,
} from "@/components/ui";
import { accountRequest } from "@/lib/account";
import { errorMessage } from "@/lib/api";
import type { DashboardEvent, EventStatus } from "@/lib/dashboard";

type Filter = "all" | EventStatus;
const filters: Array<{ value: Filter; label: string }> = [
  { value: "all", label: "All" },
  { value: "live", label: "Live" },
  { value: "open", label: "Lobby open" },
  { value: "ready", label: "Ready" },
  { value: "completed", label: "Completed" },
];

export default function EventsPage() {
  const { data, error, refresh } = useDashboard();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState("");
  const [actionError, setActionError] = useState("");
  const { confirm, dialog } = useConfirm();

  const shown = useMemo(() => {
    const words = query.trim().toLowerCase();
    return (data?.events ?? []).filter(
      (e) =>
        (filter === "all" || e.status === filter) &&
        (!words ||
          e.title.toLowerCase().includes(words) ||
          e.roomCode.toLowerCase().includes(words)),
    );
  }, [data, filter, query]);

  async function remove(event: DashboardEvent) {
    const ok = await confirm({
      title: `Delete “${event.title}”?`,
      body: "The room, its players and their photos are deleted. This cannot be undone.",
      confirmLabel: "Delete event",
      danger: true,
    });
    if (!ok) return;
    setBusy(event.roomCode);
    setActionError("");
    try {
      await accountRequest(`/accounts/rooms/${event.roomCode}`, {
        method: "DELETE",
      });
      await refresh();
    } catch (err) {
      setActionError(errorMessage(err, "Could not delete the event"));
    }
    setBusy("");
  }

  return (
    <>
      {dialog}
      <PageHeader
        eyebrow="Events"
        title="Your events"
        description="Every room you have created. Open one to set it up or run the show."
        actions={
          <ButtonLink href="/dashboard/events/new" variant="primary">
            Create event
          </ButtonLink>
        }
      />
      <ErrorText>{error || actionError}</ErrorText>
      {!data ? (
        !error && <LoadingGrid />
      ) : data.events.length === 0 ? (
        <EmptyState>
          No events yet. Create one and it will appear here.
        </EmptyState>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <label className="relative min-w-56 flex-1">
              <span className="sr-only">Search events</span>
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
                placeholder="Search by name or room code…"
                className="pl-11"
              />
            </label>
            <div className="w-full overflow-x-auto sm:w-auto">
              <Segmented
                label="Filter by status"
                value={filter}
                onChange={setFilter}
                options={filters}
              />
            </div>
          </div>
          {shown.length ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {shown.map((event) => (
                <EventCard
                  key={event.roomCode}
                  event={event}
                  extraActions={
                    <Button
                      variant="quiet"
                      aria-label={`Delete ${event.title}`}
                      disabled={busy === event.roomCode}
                      onClick={() => void remove(event)}
                      className="hover:text-danger"
                    >
                      {busy === event.roomCode ? (
                        <Loader2
                          size={16}
                          aria-hidden
                          className="animate-spin motion-reduce:animate-none"
                        />
                      ) : (
                        <Trash2 size={16} aria-hidden />
                      )}
                    </Button>
                  }
                />
              ))}
            </div>
          ) : (
            <EmptyState>No events match this filter.</EmptyState>
          )}
        </>
      )}
    </>
  );
}
