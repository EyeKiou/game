import { Check, Play, SkipForward } from "lucide-react";
import { Badge, Button, Notice } from "@/components/ui";
import type { SampleWord } from "@/lib/games";
import type { WordTurnView } from "@gameon/types";

/** Runs Describe the Word: the word, what nobody may say, and the buttons for the current turn. */
export function DescribePanel({
  turn,
  index,
  item,
  playing,
  onAction,
}: {
  turn: WordTurnView;
  index: number;
  item?: SampleWord;
  /** False once the round is over. */
  playing: boolean;
  onAction: (action: string, payload: object) => void;
}) {
  const { ended, next } = turn;
  const nextUp = next?.giverName
    ? [next.giverName, next.sideName].filter(Boolean).join(", ")
    : (next?.sideName ?? "the next player");
  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted">
        Turn {turn.number} of {turn.total}:{" "}
        <b className="text-white">{turn.giverName}</b> describes
        {turn.sideName && ` for ${turn.sideName}`}.
      </p>
      {!ended && (
        <div className="grid gap-3 rounded-xl bg-raised/60 p-4">
          <p className="font-display text-3xl font-bold wrap-break-word">
            {item?.word?.en}
            {item?.word?.el !== item?.word?.en && (
              <span className="text-muted"> / {item?.word?.el}</span>
            )}
          </p>
          {(["en", "el"] as const).map((lang) => (
            <div key={lang} className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted">Forbidden:</span>
              {item?.taboo?.[lang]?.map((text) => (
                <Badge key={text} tone="danger">
                  {text}
                </Badge>
              ))}
            </div>
          ))}
        </div>
      )}
      {playing && !ended && (
        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="primary"
            size="lg"
            onClick={() => onAction("correct-word", { index })}
          >
            <Check size={20} aria-hidden /> Correct +20
          </Button>
          <Button size="lg" onClick={() => onAction("skip-word", { index })}>
            <SkipForward size={20} aria-hidden /> Skip
          </Button>
        </div>
      )}
      {playing && ended && (
        <Notice title="Time is up">
          {next
            ? `Call ${nextUp} to the front, then start the turn.`
            : "That was the last turn. The round ends by itself."}
        </Notice>
      )}
      {playing && next && (
        <Button
          variant={ended ? "primary" : "quiet"}
          className={ended ? undefined : "justify-self-end"}
          size={ended ? "lg" : undefined}
          onClick={() => onAction("next-turn", { turn: turn.number - 1 })}
        >
          <Play size={18} aria-hidden />
          {ended ? `Start turn: ${nextUp}` : "End this turn and start the next"}
        </Button>
      )}
      <ul className="flex flex-wrap gap-2">
        {turn.sides.map((side) => (
          <li
            key={side.id}
            className="rounded-xl bg-raised/60 px-4 py-2 text-sm font-semibold"
          >
            {side.name ?? "Words guessed"}:{" "}
            <span className="tabular-nums">{side.words}</span>
            {side.name && (side.words === 1 ? " word" : " words")}
          </li>
        ))}
      </ul>
    </div>
  );
}
