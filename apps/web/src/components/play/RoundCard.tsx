import { CircleCheckBig } from "lucide-react";
import { useState } from "react";
import { GameBrief } from "@/components/games/GameBrief";
import { GameIcon } from "@/components/games/GameIcon";
import { MultipleChoicePad } from "@/components/games/MultipleChoicePad";
import { MysteryCurtainGrid } from "@/components/games/MysteryCurtainGrid";
import { PictureClue } from "@/components/games/PictureClue";
import { QuestionLoading } from "@/components/games/QuestionLoading";
import { WordPuzzleBoard } from "@/components/games/WordPuzzleBoard";
import { Card, ErrorText, Notice } from "@/components/ui";
import { usePicturesReady } from "@/hooks/usePicturesReady";
import { useSecondsLeft } from "@/hooks/useSecondsLeft";
import type { SendResult } from "@/hooks/usePlayerRoom";
import { cx } from "@/lib/cx";
import { isQuestionClosed, isRoomGame, stateLabels } from "@/lib/games";
import { copy, Lang } from "@/lib/i18n";
import type { GamePlayerState } from "@gameon/types";
import { LetterPad } from "./LetterPad";
import { AnswerForm } from "./AnswerForm";
import { RoundTimer } from "./RoundTimer";

type Props = {
  game: GamePlayerState;
  participantId: string;
  lang: Lang;
  onAnswer: (input: unknown) => Promise<SendResult>;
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
  // Called while waiting too, so the first picture is here before the round starts.
  const picturesReady = usePicturesReady(view);
  const loading = !waiting && !picturesReady;
  const asking = !waiting && !loading;
  return (
    <Card className={cx(active && "ring-brand/30")}>
      {seconds !== null ? (
        <RoundTimer
          seconds={seconds}
          paused={game.timer.paused}
          pausedLabel={t.paused}
          label={stateLabels[game.state][lang]}
        />
      ) : (
        <div className="flex items-center gap-3 text-sm font-semibold text-muted">
          <GameIcon gameId={view.gameId} size="sm" />
          {stateLabels[game.state][lang]}
        </div>
      )}
      {asking && view.category && (
        <p className="text-xs font-semibold tracking-wide text-cyan uppercase">
          {view.category}
        </p>
      )}
      {loading ? (
        <QuestionLoading size="phone" />
      ) : (
        <h1
          className={cx(
            "text-balance",
            ((asking && view.prompt) || "").length > 80
              ? "text-2xl"
              : "text-3xl",
          )}
        >
          {(asking && view.prompt) || game.prompt || t.watchTv}
        </h1>
      )}
      {waiting && (
        <>
          <GameBrief gameId={view.gameId} langs={[lang]} size="phone" />
          <p className="text-muted">{t.getReady}</p>
        </>
      )}
      {asking && view.image && <PictureClue image={view.image} size="phone" />}
      {asking && view.hint && <p className="text-muted">{view.hint}</p>}
      {asking && view.puzzle && <WordPuzzleBoard puzzle={view.puzzle} />}
      {active && asking && (
        <Answer
          game={game}
          participantId={participantId}
          lang={lang}
          onAnswer={onAnswer}
        />
      )}
      {!active && asking && <p className="text-muted">{t.watchTv}</p>}
    </Card>
  );
}

function Answer({ game, participantId, lang, onAnswer }: Props) {
  const t = copy[lang];
  const view = game.moduleState;
  const [choice, setChoice] = useState("");
  const [status, setStatus] = useState<"idle" | "sent" | "refused" | "failed">(
    "idle",
  );
  const locked = status === "sent" || !!view.submitted;
  // Someone else was first or time ran out, so this phone cannot answer any more.
  const tooLate = !locked && (status === "refused" || isQuestionClosed(game));
  const failed = !locked && !tooLate && status === "failed";

  async function send(input: unknown) {
    setStatus("sent");
    const result = await onAnswer(input);
    if (result !== "accepted") setStatus(result);
  }

  if (view.outIds?.includes(participantId))
    return <Notice>{t.roundOut}</Notice>;
  // In a team game the winner is the team.
  if (
    view.winnerIds?.some((id) => id === participantId || id === game.team?.id)
  )
    return <Notice>{t.roundWon}</Notice>;
  if (
    view.gameId === "comeback-challenge" &&
    !view.finalistIds?.includes(participantId)
  )
    return <Notice>{t.comebackOnly}</Notice>;
  if (isRoomGame(view.gameId)) return <Notice>{t.roomGame}</Notice>;
  if (view.turn && !view.secretWord) {
    const { ended, next, memberIds, giverName, sideName } = view.turn;
    if (ended)
      return (
        <Notice title={t.turnOver}>
          {next?.giverName && `${t.nextDescriber}: ${next.giverName}`}
        </Notice>
      );
    return memberIds.includes(participantId) ? (
      <Notice title={t.guessAloud}>
        {giverName} {t.isDescribing}
      </Notice>
    ) : (
      <Notice title={`${t.turnOf} ${sideName ?? giverName}`}>
        {t.listenOnly}
      </Notice>
    );
  }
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
    const { gift, reveal } = view;
    const chosen = gift?.pickerId === participantId;
    const canPick = chosen && !gift.done;
    return (
      <>
        {reveal ? (
          <Notice title={chosen ? t.giftYours : `${gift?.pickerName}:`}>
            {reveal}
          </Notice>
        ) : chosen ? (
          <Notice>{locked ? t.giftPicked : t.giftPick}</Notice>
        ) : (
          <Notice>
            {gift?.pickerName} {t.giftWait}
          </Notice>
        )}
        <MysteryCurtainGrid
          boxes={view.boxes}
          disabled={!canPick || locked}
          onSelect={(boxId) => void send({ boxId })}
        />
        {(status === "failed" || status === "refused") && (
          <ErrorText>{t.sendFailed}</ErrorText>
        )}
      </>
    );
  }
  if (view.gameId === "spin-and-solve")
    return isQuestionClosed(game) ? (
      <Notice>{t.tooLate}</Notice>
    ) : (
      <LetterPad
        puzzle={view.puzzle}
        tried={view.triedLetters ?? []}
        waitUntil={view.waitUntil}
        lang={lang}
        onSend={(answer) => onAnswer({ answer })}
      />
    );
  return (
    <>
      {view.options ? (
        <MultipleChoicePad
          options={view.options}
          images={view.optionImages}
          chosen={locked ? choice : undefined}
          disabled={locked || tooLate}
          onChoose={(answer) => {
            setChoice(answer);
            void send({ answer });
          }}
        />
      ) : (
        !locked &&
        !tooLate && (
          <>
            <AnswerForm
              placeholder={t.answerPlaceholder}
              submitLabel={t.submitAnswer}
              maxLength={250}
              buzzer={view.gameId === "picture-duel"}
              onSubmit={(answer) => void send(answer)}
            />
          </>
        )
      )}
      {locked && <LockedIn title={t.sent} hint={t.watchTv} />}
      {tooLate && <Notice>{t.tooLate}</Notice>}
      {failed && <ErrorText>{t.sendFailed}</ErrorText>}
    </>
  );
}

/** The answer is in: say so clearly, then send eyes back to the TV. */
function LockedIn({ title, hint }: { title: string; hint: string }) {
  return (
    <div
      role="status"
      className="flex animate-rise items-center gap-3 rounded-xl bg-success/10 p-4 ring-1 ring-success/40 motion-reduce:animate-none"
    >
      <CircleCheckBig
        size={28}
        className="shrink-0 animate-pop text-success motion-reduce:animate-none"
        aria-hidden
      />
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted">{hint}</p>
      </div>
    </div>
  );
}
