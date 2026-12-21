"use client";
import { Gift, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { useDashboard } from "@/components/dashboard/DashboardProvider";
import { LoadingGrid, PageHeader } from "@/components/dashboard/DashboardUI";
import { defaultEvent, EventPicker } from "@/components/dashboard/EventPicker";
import { Badge, ButtonLink, EmptyState, ErrorText } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import { loadHostState } from "@/lib/dashboard";
import type { GameHostState } from "@gameon/types";

export default function PrizesPage() {
  const { data, error } = useDashboard();
  const [picked, setPicked] = useState("");
  const [host, setHost] = useState<GameHostState | null>(null);
  const [loadError, setLoadError] = useState("");

  const events = data?.events.filter((e) => e.snapshot) ?? [];
  const code = picked || defaultEvent(events);

  useEffect(() => {
    if (!code) return;
    let active = true;
    setHost(null);
    setLoadError("");
    loadHostState(code).then(
      (state) => active && setHost(state),
      (err) =>
        active && setLoadError(errorMessage(err, "Could not load prizes")),
    );
    return () => {
      active = false;
    };
  }, [code]);

  const nameOf = (id?: string) =>
    host?.participantPrivateState.find((p) => p.id === id)?.firstName;
  const prizes = host?.prizes ?? [];
  const awarded = prizes.filter((p) => p.awardedTo).length;

  return (
    <>
      <PageHeader
        eyebrow="Prizes"
        title="Prizes and rewards"
        description="Prizes add bonus points when awarded. Add and award them from the host screen's Setup tab."
        actions={
          code && <ButtonLink href={`/host/${code}`}>Manage prizes</ButtonLink>
        }
      />
      <ErrorText>{error || loadError}</ErrorText>
      {!data ? (
        !error && <LoadingGrid />
      ) : events.length === 0 ? (
        <EmptyState>Create an event to start adding prizes.</EmptyState>
      ) : (
        <>
          <EventPicker events={events} value={code} onChange={setPicked} />
          {!host ? (
            !loadError && <LoadingGrid rows={2} />
          ) : prizes.length === 0 ? (
            <EmptyState>
              No prizes in this event yet. Add them in the host screen under
              Setup.
            </EmptyState>
          ) : (
            <>
              <p className="text-sm text-muted">
                {awarded} of {prizes.length} awarded
              </p>
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {prizes.map((prize) => {
                  const winner = nameOf(prize.awardedTo);
                  return (
                    <li
                      key={prize.id}
                      className={
                        prize.awardedTo
                          ? "grid gap-4 rounded-2xl bg-yellow/[0.07] p-5 ring-1 ring-yellow/40"
                          : "grid gap-4 rounded-2xl bg-panel p-5 ring-1 ring-white/[0.06]"
                      }
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span
                          aria-hidden
                          className="grid size-11 place-items-center rounded-xl bg-yellow/15 text-yellow"
                        >
                          {prize.awardedTo ? (
                            <Trophy size={22} />
                          ) : (
                            <Gift size={22} />
                          )}
                        </span>
                        <Badge tone={prize.awardedTo ? "prize" : "neutral"}>
                          {prize.awardedTo ? "Awarded" : "Not awarded"}
                        </Badge>
                      </div>
                      <div>
                        <h3 className="text-lg">{prize.name}</h3>
                        <p className="text-sm text-muted">
                          +{prize.bonusPoints} bonus points
                        </p>
                      </div>
                      {prize.awardedTo && (
                        <p className="text-sm">
                          Won by{" "}
                          <b className="text-yellow">
                            {winner ?? "a former player"}
                          </b>
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </>
      )}
    </>
  );
}
