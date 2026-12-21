"use client";
import { useMemo, useState } from "react";
import { useDashboard } from "@/components/dashboard/DashboardProvider";
import { LoadingGrid, PageHeader } from "@/components/dashboard/DashboardUI";
import {
  formatLabels,
  GameCard,
  gameFormat,
  typeLabels,
} from "@/components/dashboard/GameCard";
import { Button, EmptyState, Segmented } from "@/components/ui";
import type { GameModuleMetadata } from "@gameon/types";

type TypeFilter = "all" | GameModuleMetadata["type"];
type FormatFilter = "all" | keyof typeof formatLabels;

export default function GamesPage() {
  const { catalog } = useDashboard();
  const [type, setType] = useState<TypeFilter>("all");
  const [format, setFormat] = useState<FormatFilter>("all");
  const [audience, setAudience] = useState(false);

  // Only offer the filters this catalog can actually narrow down.
  const types = useMemo(
    () => [...new Set(catalog.map((g) => g.type))],
    [catalog],
  );
  const voting = catalog.filter((g) => g.supportsAudienceVoting).length;
  const canFilterAudience = voting > 0 && voting < catalog.length;
  const shown = catalog.filter(
    (g) =>
      (type === "all" || g.type === type) &&
      (format === "all" || gameFormat(g) === format) &&
      (!audience || g.supportsAudienceVoting),
  );

  return (
    <>
      <PageHeader
        eyebrow="Game library"
        title={`${catalog.length || ""} games ready to play`.trim()}
        description="Add games to a show from the host screen. Every game comes with sample questions you can edit per event."
      />
      {catalog.length === 0 ? (
        <LoadingGrid rows={2} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            {types.length > 1 && (
              <Segmented
                label="Game type"
                value={type}
                onChange={setType}
                options={[
                  { value: "all", label: "All types" },
                  ...types.map((t) => ({ value: t, label: typeLabels[t] })),
                ]}
              />
            )}
            <Segmented
              label="Players"
              value={format}
              onChange={setFormat}
              options={[
                { value: "all", label: "Any size" },
                { value: "duel", label: formatLabels.duel },
                { value: "group", label: formatLabels.group },
                { value: "everyone", label: formatLabels.everyone },
              ]}
            />
            {canFilterAudience && (
              <Button
                aria-pressed={audience}
                onClick={() => setAudience((on) => !on)}
                className={audience ? "bg-brand/20 ring-brand/50" : undefined}
              >
                Audience vote
              </Button>
            )}
          </div>
          {shown.length ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {shown.map((game) => (
                <GameCard key={game.id} game={game} />
              ))}
            </div>
          ) : (
            <EmptyState>No games match these filters.</EmptyState>
          )}
        </>
      )}
    </>
  );
}
