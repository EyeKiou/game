import { useState } from "react";
import { Check, LoaderCircle, RotateCcw } from "lucide-react";
import { GameArt } from "@/components/games/GameArt";
import { Button, useConfirm } from "@/components/ui";
import type { Send } from "@/hooks/useHostRoom";
import { useSecondsLeft } from "@/hooks/useSecondsLeft";
import { cx } from "@/lib/cx";
import { canPlayAgain } from "@/lib/games";
import { nextStep, showSteps, type HostRequest } from "@/lib/showFlow";
import type { GameHostState } from "@gameon/types";

/** Always on screen: where the show is, and the one button that moves it on. */
export function ControlBar({
  game,
  send,
}: {
  game: GameHostState;
  send: Send;
}) {
  const seconds = useSecondsLeft(game);
  const { confirm, dialog } = useConfirm();
  const [busy, setBusy] = useState(false);
  const { step, label, hint, disabled, requests } = nextStep(game);
  const control = (action: string) => void send("control", { action });

  async function run(steps: HostRequest[]) {
    setBusy(true);
    for (const [path, body] of steps) if (!(await send(path, body))) break;
    setBusy(false);
  }

  return (
    <section
      aria-label="Show controls"
      className="sticky top-3 z-10 grid gap-4 rounded-2xl bg-navy/95 p-4 shadow-bar ring-1 ring-line backdrop-blur-md sm:p-5"
    >
      {step !== null && <Steps current={step} />}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-1 basis-52 items-center gap-4">
          {game.currentGame && (
            <GameArt
              gameId={game.currentGame.id}
              cover={game.currentGame.cover}
            />
          )}
          <div className="min-w-0">
            <h2 className="text-xl">
              {game.currentGame?.title.en ??
                (game.state === "FINAL_PODIUM"
                  ? "Show complete"
                  : "Ready to start?")}
            </h2>
            <p className="text-sm text-muted">{hint}</p>
          </div>
        </div>
        {seconds !== null && (
          <b
            role="timer"
            aria-label={`${seconds} seconds left${game.timer.paused ? ", paused" : ""}`}
            className={cx(
              "flex items-baseline gap-2 rounded-xl px-4 py-2 font-display text-4xl leading-none tabular-nums ring-1",
              seconds <= 5 && !game.timer.paused
                ? "bg-pink/15 text-pink ring-pink/40"
                : "bg-canvas ring-line",
            )}
          >
            {seconds}
            {game.timer.paused && (
              <span className="text-sm font-semibold text-muted">Paused</span>
            )}
          </b>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {game.state === "ROUND_ACTIVE" &&
            (game.timer.endsAt || game.timer.paused) && (
              <Button
                variant="quiet"
                onClick={() => control(game.timer.paused ? "resume" : "pause")}
              >
                {game.timer.paused ? "Resume" : "Pause"}
              </Button>
            )}
          {game.currentGame && (
            <>
              {dialog}
              <Button
                variant="quiet"
                onClick={async () =>
                  (await confirm({
                    title: "Skip this game?",
                    body: "The current game ends now and the show moves on. Scores are kept.",
                    confirmLabel: "Skip game",
                  })) && control("skip")
                }
              >
                Skip game
              </Button>
              <Button
                variant="quiet"
                onClick={async () =>
                  (await confirm({
                    title: "Stop this game?",
                    body: "The round ends and everyone goes back to the lobby. Scores are kept.",
                    confirmLabel: "Stop game",
                    danger: true,
                  })) && control("end")
                }
              >
                Stop
              </Button>
            </>
          )}
          {game.state === "LEADERBOARD" &&
            game.currentGame &&
            canPlayAgain(game.currentGame.id) && (
              <Button
                size="lg"
                disabled={busy}
                onClick={() =>
                  void run([["control", { action: "play-again" }]])
                }
              >
                <RotateCcw size={18} aria-hidden /> Play again, new players
              </Button>
            )}
          <Button
            variant="primary"
            size="lg"
            disabled={disabled || busy}
            aria-busy={busy}
            onClick={() => void run(requests)}
          >
            {busy && (
              <LoaderCircle
                size={18}
                className="animate-spin motion-reduce:animate-none"
                aria-hidden
              />
            )}
            {label}
          </Button>
        </div>
      </div>
    </section>
  );
}

function Steps({ current }: { current: number }) {
  return (
    <ol className="grid grid-cols-4 gap-2 text-xs font-semibold sm:text-sm">
      {showSteps.map((name, i) => (
        <li
          key={name}
          aria-current={i === current ? "step" : undefined}
          className={cx(
            "flex items-center gap-1 border-t-2 pt-2 transition-colors",
            i < current && "border-brand text-brand-soft",
            i === current && "border-cyan text-white",
            i > current && "border-line text-muted",
          )}
        >
          <span className="truncate">{name}</span>
          {i < current && (
            <Check size={14} className="shrink-0" aria-label="done" />
          )}
        </li>
      ))}
    </ol>
  );
}
