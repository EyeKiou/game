import { Minus, Plus, Trophy, UserX } from "lucide-react";
import { Avatar, Badge, Button, Notice, Select } from "@/components/ui";
import type { Send } from "@/hooks/useHostRoom";
import {
  countLabels,
  isQuestionClosed,
  refereeEndsRound,
  type refereeStyle,
} from "@/lib/games";
import { stageSides } from "@/lib/stageSides";
import type { GameHostState } from "@gameon/types";

const hints = {
  race: "Tap the first player to finish. They get 100 points.",
  knockout: "Tap Out when a player is out. The last one left gets 100 points.",
  count: "Keep count as it happens. The first to finish gets 100 points.",
};

const timeUpHints = {
  race: "Time is up. Tap whoever got closest, or end the round without a winner.",
  knockout:
    "Time is up. Play on until one is left, or tap the winner yourself.",
  count:
    "Time is up. Add anything that still counts, then tap the winner. A tie? Let them play one more point.",
};

/** The host's whistle for games played in the room: who finished, who is out, who scored. */
export function RefereePanel({
  game,
  style,
  send,
}: {
  game: GameHostState;
  style: NonNullable<ReturnType<typeof refereeStyle>>;
  send: Send;
}) {
  const { gameId } = game.moduleState;
  const sides = stageSides(game);
  const winners = sides.filter((side) => side.won);
  const decided = winners.length > 0;
  const timeIsUp =
    !decided && refereeEndsRound(gameId) && isQuestionClosed(game);
  const best = Math.max(0, ...sides.map((side) => side.goals));
  const host = (action: string, payload: object) =>
    void send("host-action", { action, payload });
  return (
    <div className="grid gap-3">
      {decided ? (
        <Notice
          title={`${winners.map((w) => w.name).join(", ")} won the round`}
        >
          Wrong player? Use Undo in Players, then give the points yourself.
        </Notice>
      ) : (
        <p className="text-sm text-muted">
          {timeIsUp && gameId !== "cup-tower"
            ? timeUpHints[style]
            : gameId === "cup-tower"
              ? "Tap the player whose tower wins. They get 100 points."
              : hints[style]}
        </p>
      )}
      <ul className="grid gap-2">
        {sides.map((side) => (
          <li
            key={side.id}
            className="flex flex-wrap items-center gap-3 rounded-xl bg-raised/60 p-2 pl-3"
          >
            {side.person && <Avatar person={side.person} />}
            <span className="min-w-0 flex-1 font-semibold wrap-break-word">
              {side.name}
            </span>
            {side.won && <Badge tone="success">Winner</Badge>}
            {style === "race" && !decided && (
              <Button
                aria-label={`${side.name} is the winner`}
                onClick={() => host("goal", { sideId: side.id })}
              >
                <Trophy size={16} aria-hidden /> Winner
              </Button>
            )}
            {style !== "race" && timeIsUp && !side.out && (
              <Button
                variant={
                  style === "count" && best > 0 && side.goals === best
                    ? "primary"
                    : "secondary"
                }
                aria-label={`${side.name} is the winner`}
                onClick={() => host("name-winner", { sideId: side.id })}
              >
                <Trophy size={16} aria-hidden /> Winner
              </Button>
            )}
            {style === "knockout" && side.out && (
              <Badge tone="danger">Out</Badge>
            )}
            {style === "knockout" && !decided && (
              <Button
                variant={side.out ? "secondary" : "danger"}
                aria-label={
                  side.out
                    ? `Bring ${side.name} back in`
                    : `${side.name} is out`
                }
                onClick={() =>
                  host(side.out ? "back-in" : "knock-out", {
                    participantId: side.id,
                  })
                }
              >
                {side.out ? (
                  "Back in"
                ) : (
                  <>
                    <UserX size={16} aria-hidden /> Out
                  </>
                )}
              </Button>
            )}
            {style === "count" && (
              <CountControl
                gameId={gameId}
                name={side.name}
                count={side.goals}
                target={game.moduleState.goalTarget ?? 1}
                decided={decided}
                onStep={(delta) => host("goal", { sideId: side.id, delta })}
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One step at a time, or straight to a number when several fall at once. */
function CountControl({
  gameId,
  name,
  count,
  target,
  decided,
  onStep,
}: {
  gameId: string;
  name: string;
  count: number;
  target: number;
  decided: boolean;
  onStep: (delta: number) => void;
}) {
  const { button, unit, remaining } = countLabels(gameId);
  const shown = (n: number) => (remaining ? target - n : n);
  return (
    <div className="flex items-center gap-2">
      <Button
        aria-label={`Take one back from ${name}`}
        disabled={decided || !count}
        onClick={() => onStep(-1)}
      >
        <Minus size={16} aria-hidden />
      </Button>
      <Select
        aria-label={`${name}: ${unit}`}
        className="w-20 font-display font-bold tabular-nums"
        disabled={decided}
        value={count}
        onChange={(e) => onStep(Number(e.target.value) - count)}
      >
        {Array.from({ length: target + 1 }, (_, n) => (
          <option key={n} value={n}>
            {shown(n)}
          </option>
        ))}
      </Select>
      <Button
        variant="primary"
        aria-label={`${button} for ${name}`}
        disabled={decided}
        onClick={() => onStep(1)}
      >
        <Plus size={16} aria-hidden /> {button}
      </Button>
    </div>
  );
}
