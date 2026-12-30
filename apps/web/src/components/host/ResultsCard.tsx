import { Trophy } from "lucide-react";
import { Card } from "@/components/ui";
import type { RoundResult } from "@gameon/types";

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
});

/** Who won and lost each refereed round, newest first. */
export function ResultsCard({ results }: { results: RoundResult[] }) {
  return (
    <Card
      title="Round results"
      hint="Games you referee in the room, and who won which gift. Undoing a win also removes it here."
    >
      <ol className="grid gap-2">
        {[...results].reverse().map((result) => (
          <li
            key={result.finishedAt}
            className="grid gap-1 rounded-xl bg-raised/60 px-4 py-3"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <b>{result.title.en}</b>
              <time
                dateTime={result.finishedAt}
                className="text-sm text-muted tabular-nums"
              >
                {timeFormat.format(new Date(result.finishedAt))}
              </time>
            </div>
            <p className="flex items-center gap-2 text-sm">
              <Trophy
                size={14}
                className="shrink-0 text-yellow"
                aria-label="Won"
              />
              {result.winners.join(", ")}
              {result.prize && `: ${result.prize.en}`}
            </p>
            {result.losers.length > 0 && (
              <p className="text-sm text-muted">
                Lost: {result.losers.join(", ")}
              </p>
            )}
          </li>
        ))}
      </ol>
    </Card>
  );
}
