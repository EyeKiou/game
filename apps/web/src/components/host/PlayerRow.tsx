import type { ReactNode } from "react";
import { Avatar, Badge, Button, Disclosure, ListRow } from "@/components/ui";
import type { Send } from "@/hooks/useHostRoom";
import type { GameHostState, Participant } from "@gameon/types";

/** −100 / +100, for a player or a team. */
export function PointButtons({
  name,
  onScore,
}: {
  name: string;
  onScore: (delta: number) => void;
}) {
  return (
    <>
      <Button
        aria-label={`Take 100 points from ${name}`}
        onClick={() => onScore(-100)}
      >
        −100
      </Button>
      <Button
        aria-label={`Give 100 points to ${name}`}
        onClick={() => onScore(100)}
      >
        +100
      </Button>
    </>
  );
}

/** One scoring player. Extra actions passed as children join the "More" menu. */
export function PlayerRow({
  person: p,
  game,
  send,
  children,
}: {
  person: Participant;
  game: GameHostState;
  send: Send;
  children?: ReactNode;
}) {
  const score = (body: object) =>
    void send("score", { participantId: p.id, delta: 0, ...body });
  const eliminated = p.competitionStatus === "ELIMINATED";
  function scoreBySpeed() {
    const duration = (game.currentGame?.defaultDurationSec ?? 30) * 1000;
    const remaining = game.timer.endsAt
      ? Math.max(0, Date.parse(game.timer.endsAt) - Date.now())
      : 0;
    score({
      action: "auto",
      correct: true,
      timeMs: duration - remaining,
      maxPoints: 100,
    });
  }
  return (
    <ListRow
      leading={<Avatar person={p} />}
      title={
        <>
          {p.firstName} {eliminated && <Badge tone="danger">Eliminated</Badge>}
        </>
      }
      meta={`${p.employeeScore} points${p.audienceScore ? ` · ${p.audienceScore} audience` : ""}${p.connected ? "" : " · Offline"}`}
      actions={
        <PointButtons
          name={p.firstName}
          onScore={(delta) => score({ delta })}
        />
      }
    >
      <Disclosure label="More">
        <div className="flex flex-wrap gap-2">
          {game.state === "ROUND_ACTIVE" && (
            <Button onClick={scoreBySpeed}>Score by speed</Button>
          )}
          <Button onClick={() => score({ field: "audienceScore", delta: 10 })}>
            Audience +10
          </Button>
          <Button
            onClick={() =>
              score({ action: eliminated ? "reinstate" : "eliminate" })
            }
          >
            {eliminated ? "Bring back" : "Eliminate"}
          </Button>
          {children}
        </div>
      </Disclosure>
    </ListRow>
  );
}
