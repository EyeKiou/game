import { Button, Card } from "@/components/ui";
import type { Send } from "@/hooks/useHostRoom";
import type { GameHostState } from "@gameon/types";

export function TvCard({ game, send }: { game: GameHostState; send: Send }) {
  const control = (action: string) => void send("control", { action });
  const votes = game.audienceVotes.length;
  return (
    <Card
      title="TV extras"
      hint="For sound, click Fullscreen or Sound once on the TV."
    >
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={() => control("cue:fanfare")}>Fanfare</Button>
        <Button onClick={() => control("cue:buzzer")}>Buzzer</Button>
        <Button
          className="col-span-2"
          onClick={() => control("toggle-leaderboard")}
        >
          {game.leaderboardVisible ? "Hide leaderboard" : "Show leaderboard"}
        </Button>
        <Button className="col-span-2" onClick={() => control("toggle-voting")}>
          {game.audienceVotingEnabled
            ? `Close audience vote (${votes})`
            : "Open audience vote"}
        </Button>
        {votes > 0 && (
          <Button
            className="col-span-2"
            onClick={() => control("reveal-votes")}
          >
            Show vote results
          </Button>
        )}
      </div>
    </Card>
  );
}
