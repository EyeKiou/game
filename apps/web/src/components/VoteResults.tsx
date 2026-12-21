import type { GamePublicState } from "@gameon/types";

export function VoteResults({
  results,
}: {
  results: GamePublicState["audienceResults"];
}) {
  const total = results.reduce((sum, row) => sum + row.votes, 0);
  return (
    <ul className="grid gap-3">
      {results.map(({ choice, votes }) => (
        <li
          key={choice}
          className="relative overflow-hidden rounded-xl bg-raised"
        >
          <div
            className="absolute inset-y-0 left-0 bg-brand/60"
            style={{ width: `${(votes / total) * 100}%` }}
          />
          <div className="relative flex justify-between gap-3 px-4 py-2 font-semibold">
            <span className="wrap-anywhere">{choice}</span>
            <span className="tabular-nums">{votes}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
