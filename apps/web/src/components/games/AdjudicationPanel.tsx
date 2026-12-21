import { Badge, Button, EmptyState, List, ListRow } from "@/components/ui";
import { matchesAnswer } from "@/lib/games";
import type { Participant } from "@gameon/types";

type Verdict = "CORRECT" | "INCORRECT";

/** Player answers, first one on top. Auto-scored games show the result instead of buttons. */
export function AdjudicationPanel({
  responses,
  verdicts,
  answer,
  autoScored,
  judge = (value) => matchesAnswer(value, answer),
  participants,
  onMark,
}: {
  responses: Record<string, { value: string; submittedAt: number }>;
  verdicts: Record<string, Verdict>;
  answer?: { en?: string; el?: string };
  autoScored: boolean;
  /** Whether one answer is right. Defaults to matching the answer in either language. */
  judge?: (value: string) => boolean;
  participants: Participant[];
  onMark: (participantId: string, correct: boolean) => void;
}) {
  const rows = Object.entries(responses).sort(
    ([, a], [, b]) => a.submittedAt - b.submittedAt,
  );
  if (!rows.length)
    return <EmptyState>Answers appear here. Only you can see them.</EmptyState>;
  return (
    <List>
      {rows.map(([id, { value }]) => {
        const matches = judge(value);
        const verdict = autoScored
          ? matches
            ? "CORRECT"
            : "INCORRECT"
          : verdicts[id];
        return (
          <ListRow
            key={id}
            title={value}
            meta={participants.find((p) => p.id === id)?.firstName ?? "Player"}
            actions={
              verdict ? (
                <Badge tone={verdict === "CORRECT" ? "success" : "danger"}>
                  {verdict === "CORRECT" ? "Correct" : "Wrong"}
                </Badge>
              ) : (
                <>
                  {matches && <Badge tone="success">Matches</Badge>}
                  <Button onClick={() => onMark(id, false)}>Wrong</Button>
                  <Button variant="primary" onClick={() => onMark(id, true)}>
                    Correct +100
                  </Button>
                </>
              )
            }
          />
        );
      })}
    </List>
  );
}
