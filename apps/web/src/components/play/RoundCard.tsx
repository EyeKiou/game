import { useState } from "react";
import { GameBrief } from "@/components/games/GameBrief";
import { GameIcon } from "@/components/games/GameIcon";
import { MultipleChoicePad } from "@/components/games/MultipleChoicePad";
import { MysteryCurtainGrid } from "@/components/games/MysteryCurtainGrid";
import { PictureClue } from "@/components/games/PictureClue";
import { WordPuzzleBoard } from "@/components/games/WordPuzzleBoard";
import { Card, ErrorText, Notice } from "@/components/ui";
import { useSecondsLeft } from "@/hooks/useSecondsLeft";
import { cx } from "@/lib/cx";
import { isRoomGame, stateLabels } from "@/lib/games";
import { copy, Lang } from "@/lib/i18n";
import type { GamePlayerState } from "@gameon/types";
import { AnswerForm } from "./AnswerForm";

type Props = {
  game: GamePlayerState;
  participantId: string;
  lang: Lang;
  onAnswer: (input: unknown) => Promise<boolean>;
};

/** The current game on a phone. Mount it with a key per prompt so each one starts clean. */
export function RoundCard({ game, participantId, lang, onAnswer }: Props) {
  const t = copy[lang];
  const view = game.moduleState;
  const seconds = useSecondsLeft(game);
  const active = game.state === "ROUND_ACTIVE";
  // The question stays hidden until the round starts, so nobody gets a head start.
  const waiting =
    game.state === "GAME_INTRO" || game.state === "CONTESTANT_SELECTION";
  return (
    <Card>
      <div className="flex items-center justify-between gap-3 text-sm font-semibold text-muted">
        <span className="flex min-w-0 items-center gap-3">
          <GameIcon gameId={view.gameId} size="sm" />
          {stateLabels[game.state][lang]}
        </span>
        {seconds !== null && (
          <b
            className={cx(
              "rounded-xl px-3 py-1 font-display text-2xl tabular-nums ring-1",
              seconds <= 5 && !game.timer.paused
                ? "bg-pink/15 text-pink ring-pink/40"
                : "bg-canvas text-white ring-line",
            )}
          >
            {game.timer.paused && `${t.paused} · `}
            {seconds}
          </b>
        )}
      </div>
      <h1 className="text-3xl">
        {(!waiting && view.prompt) || game.prompt || t.watchTv}
      </h1>
      {waiting && (
        <>
          <GameBrief gameId={view.gameId} langs={[lang]} size="phone" />
          <p className="text-muted">{t.getReady}</p>
        </>
      )}
      {!waiting && view.image && (
        <PictureClue image={view.image} size="phone" />
      )}
      {!waiting && view.hint && <p className="text-muted">{view.hint}</p>}
      {!waiting && view.puzzle && <WordPuzzleBoard puzzle={view.puzzle} />}
      {active && (
        <Answer
          game={game}
          participantId={participantId}
          lang={lang}
          onAnswer={onAnswer}
        />
      )}
      {!active && !waiting && <p className="text-muted">{t.watchTv}</p>}
    </Card>
  );
}

function Answer({ game, participantId, lang, onAnswer }: Props) {
  const t = copy[lang];
  const view = game.moduleState;
  const [choice, setChoice] = useState("");
  const [sent, setSent] = useState(false);
  const [failed, setFailed] = useState(false);
  const locked = sent || !!view.submitted;

  async function send(input: unknown) {
    setSent(true);
    setFailed(false);
    if (await onAnswer(input)) return;
    setSent(false);
    setFailed(true);
  }

  if (isRoomGame(view.gameId)) return <Notice>{t.roomGame}</Notice>;
  if (view.secretWord)
    return (
      <>
        <div className="rounded-xl bg-pink/10 p-5 text-center ring-2 ring-pink">
          <p className="text-sm text-muted">{t.secretWord}</p>
          <p className="font-display text-4xl font-bold">{view.secretWord}</p>
          <p className="mt-3">
            <span className="text-muted">{t.doNotSay}:</span>{" "}
            <b>{view.taboo?.join(", ")}</b>
          </p>
        </div>
        <p className="text-muted">{t.describeAloud}</p>
      </>
    );
  if (view.boxes) {
    const chosen = view.finalistIds?.includes(participantId);
    return (
      <>
        {!chosen && <Notice>{t.giftWait}</Notice>}
        <MysteryCurtainGrid
          boxes={view.boxes}
          disabled={!chosen || locked}
          onSelect={(boxId) => void send({ boxId })}
        />
        {failed && <ErrorText>{t.sendFailed}</ErrorText>}
      </>
    );
  }
  const spelling = view.gameId === "spin-and-solve";
  return (
    <>
      {view.options ? (
        <MultipleChoicePad
          options={view.options}
          chosen={locked ? choice : undefined}
          disabled={locked}
          onChoose={(answer) => {
            setChoice(answer);
            void send({ answer });
          }}
        />
      ) : (
        !locked && (
          <>
            {spelling && <p className="text-sm text-muted">{t.oneLetter}</p>}
            <AnswerForm
              placeholder={spelling ? t.letterPlaceholder : t.answerPlaceholder}
              submitLabel={t.submitAnswer}
              maxLength={spelling ? 1 : 250}
              buzzer={view.gameId === "picture-duel"}
              onSubmit={(answer) => void send(answer)}
            />
          </>
        )
      )}
      {locked && <Notice title={t.sent} />}
      {failed && <ErrorText>{t.sendFailed}</ErrorText>}
    </>
  );
}
