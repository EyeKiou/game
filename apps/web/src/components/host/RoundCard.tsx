import { useState } from "react";
import { AdjudicationPanel } from "@/components/games/AdjudicationPanel";
import { Button, Card, Input } from "@/components/ui";
import type { ContentItem } from "@/lib/gameContent";
import type { Send } from "@/hooks/useHostRoom";
import {
  isAutoScored,
  isRoomGame,
  refereeStyle,
  roundActions,
} from "@/lib/games";
import type { GameHostState } from "@gameon/types";
import { DescribePanel } from "./DescribePanel";
import { GiftPanel } from "./GiftPanel";
import { RefereePanel } from "./RefereePanel";

type Bilingual = { en?: string; el?: string };
/** The part of the server's private game state that the host sees. */
type HostModule = {
  index: number;
  items: ContentItem[];
  responses: Record<string, { value: string; submittedAt: number }>;
  adjudication: Record<string, "CORRECT" | "INCORRECT">;
  gifts?: { order: number[] };
};

export function RoundCard({
  game,
  gameId,
  send,
}: {
  game: GameHostState;
  gameId: string;
  send: Send;
}) {
  const module = game.privateState.module as HostModule | undefined;
  if (!module) return null;
  const item = module.items[module.index];
  const turn = game.moduleState.turn;
  // Describe the Word shows its word large, with the forbidden ones.
  const { gift, boxes } = game.moduleState;
  const answer = turn ? undefined : (item?.answer ?? item?.word);
  const host = (action: string, payload?: unknown) =>
    void send("host-action", { action, payload });
  const style = refereeStyle(gameId);
  const decided = !!game.moduleState.winnerIds?.length;
  const collectsAnswers = !isRoomGame(gameId) && !gift && !turn;
  return (
    <Card
      title={game.moduleState.prompt}
      hint={
        answer && (
          <>
            Answer: <b className="text-base text-white">{answer.en}</b>
            {answer.el !== answer.en && ` / ${answer.el}`}
          </>
        )
      }
    >
      <div className="flex flex-wrap gap-2 empty:hidden">
        {gameId === "spin-and-solve" && (
          <LetterForm onReveal={(letter) => host("letter", { letter })} />
        )}
        {roundActions[gameId]?.map(([action, label]) => (
          <Button key={action} disabled={decided} onClick={() => host(action)}>
            {label}
          </Button>
        ))}
      </div>
      {turn && (
        <DescribePanel
          turn={turn}
          index={module.index}
          item={item}
          playing={game.state === "ROUND_ACTIVE"}
          onAction={host}
        />
      )}
      {gift && boxes && (
        <GiftPanel
          gift={gift}
          boxes={boxes}
          items={module.items}
          order={module.gifts?.order}
          players={game.participantPrivateState.filter(
            (p) =>
              p.category === "EMPLOYEE" &&
              p.status === "APPROVED" &&
              p.competitionStatus === "ACTIVE" &&
              p.connected,
          )}
          playing={game.state === "ROUND_ACTIVE"}
          onAction={host}
        />
      )}
      {style && <RefereePanel game={game} style={style} send={send} />}
      {collectsAnswers && (
        <AdjudicationPanel
          responses={module.responses}
          verdicts={module.adjudication}
          answer={answer}
          autoScored={isAutoScored(gameId)}
          judge={
            gameId === "spin-and-solve" && item?.word
              ? (letter) =>
                  !!letter.trim() &&
                  [item.word?.en, item.word?.el].some((word) =>
                    word
                      ?.normalize("NFD")
                      .toLocaleUpperCase()
                      .includes(letter.trim().toLocaleUpperCase()),
                  )
              : undefined
          }
          participants={game.participantPrivateState}
          onMark={(participantId, correct) =>
            void send("score", {
              participantId,
              action: correct ? "correct" : "incorrect",
              delta: correct ? 100 : 0,
            })
          }
        />
      )}
    </Card>
  );
}

function LetterForm({ onReveal }: { onReveal: (letter: string) => void }) {
  const [letter, setLetter] = useState("");
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onReveal(letter);
        setLetter("");
      }}
    >
      <Input
        className="w-16 text-center"
        aria-label="Letter to reveal"
        name="letter"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        placeholder="A…"
        maxLength={1}
        value={letter}
        onChange={(e) => setLetter(e.target.value)}
      />
      <Button type="submit" disabled={!letter.trim()}>
        Reveal letter
      </Button>
    </form>
  );
}
