import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { Avatar, Card, ErrorText, Notice } from "@/components/ui";
import { VoteResults } from "@/components/VoteResults";
import { request } from "@/lib/api";
import { cx } from "@/lib/cx";
import type { copy, Lang } from "@/lib/i18n";
import type {
  GamePlayerState,
  PublicLobbySnapshot,
  PublicParticipant,
} from "@gameon/types";

/** "Who will win?": tap a player while the vote is open, then see the bars. */
export function PollCard({
  code,
  selfId,
  game,
  t,
  onVote,
}: {
  code: string;
  selfId?: string;
  game: GamePlayerState;
  t: (typeof copy)[Lang];
  onVote: (choice: string) => Promise<boolean>;
}) {
  const [people, setPeople] = useState<PublicParticipant[]>([]);
  const [choice, setChoice] = useState("");
  const [status, setStatus] = useState<"open" | "sending" | "sent" | "failed">(
    "open",
  );

  // Players are read once per poll: the room's public list, contestants only.
  const open = game.audienceVotingEnabled;
  useEffect(() => {
    let active = true;
    request<PublicLobbySnapshot>(`/events/${code}`).then(
      (room) => active && setPeople(room.participants),
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [code, open]);

  const candidates = people
    .filter((p) => p.category === "EMPLOYEE")
    .sort((a, b) => a.firstName.localeCompare(b.firstName));

  async function vote(name: string) {
    setChoice(name);
    setStatus("sending");
    setStatus((await onVote(name)) ? "sent" : "failed");
  }

  return (
    <Card
      title={t.pollQuestion}
      hint={open && status !== "sent" ? t.pickWinner : t.poll}
    >
      {open &&
        (status === "sent" ? (
          <Notice title={`${t.votedFor} ${choice}`}>{t.voted}</Notice>
        ) : candidates.length ? (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {candidates.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  disabled={status === "sending"}
                  aria-pressed={choice === p.firstName}
                  onClick={() => void vote(p.firstName)}
                  className={cx(
                    "grid w-full touch-manipulation justify-items-center gap-2 rounded-xl bg-raised p-3 text-center ring-1 transition active:scale-[0.97] disabled:opacity-60 motion-reduce:active:scale-100",
                    choice === p.firstName
                      ? "ring-2 ring-cyan"
                      : "ring-line hover:ring-brand/60",
                  )}
                >
                  <Avatar person={p} size="md" />
                  <span className="w-full truncate text-sm font-semibold">
                    {p.firstName}
                    {p.id === selfId && (
                      <span className="block text-xs font-normal text-muted">
                        {t.you}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">{t.noCandidates}</p>
        ))}
      {status === "failed" && <ErrorText>{t.sendFailed}</ErrorText>}
      {status === "sent" && !open && !game.audienceResults.length && (
        <p className="flex items-center gap-2 text-sm text-muted">
          <Check size={16} aria-hidden /> {t.voted}
        </p>
      )}
      {game.audienceResults.length > 0 && (
        <VoteResults results={game.audienceResults} people={people} />
      )}
    </Card>
  );
}
