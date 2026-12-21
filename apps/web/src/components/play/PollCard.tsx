import { useState } from "react";
import { Card, ErrorText, Notice } from "@/components/ui";
import { VoteResults } from "@/components/VoteResults";
import type { copy, Lang } from "@/lib/i18n";
import type { GamePlayerState } from "@gameon/types";
import { AnswerForm } from "./AnswerForm";

export function PollCard({
  game,
  t,
  onVote,
}: {
  game: GamePlayerState;
  t: (typeof copy)[Lang];
  onVote: (choice: string) => Promise<boolean>;
}) {
  const [status, setStatus] = useState<"open" | "sent" | "failed">("open");
  return (
    <Card title={t.poll} hint={t.pollQuestion}>
      {game.audienceVotingEnabled &&
        (status === "sent" ? (
          <Notice title={t.voted} />
        ) : (
          <AnswerForm
            placeholder={t.pollPlaceholder}
            submitLabel={t.vote}
            maxLength={100}
            onSubmit={(choice) =>
              void onVote(choice).then((ok) =>
                setStatus(ok ? "sent" : "failed"),
              )
            }
          />
        ))}
      {status === "failed" && <ErrorText>{t.sendFailed}</ErrorText>}
      {game.audienceResults.length > 0 && (
        <VoteResults results={game.audienceResults} />
      )}
    </Card>
  );
}
