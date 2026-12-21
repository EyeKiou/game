import { useState } from "react";
import { Button, Card, Disclosure, useConfirm } from "@/components/ui";
import type { Send } from "@/hooks/useHostRoom";
import type { GameHostState, GameModuleMetadata } from "@gameon/types";
import { PrizesCard } from "./PrizesCard";
import { QuestionsEditor } from "./QuestionsEditor";

export function SetupTab({
  code,
  token,
  game,
  catalog,
  sendGame,
  sendEvent,
}: {
  code: string;
  token: string;
  game: GameHostState;
  catalog: GameModuleMetadata[];
  sendGame: Send;
  sendEvent: Send;
}) {
  const { confirm, dialog } = useConfirm();
  return (
    <div className="grid gap-5">
      {dialog}
      <PrizesCard game={game} send={sendGame} />
      <Card
        title="Questions"
        hint="Every game comes with sample questions. Changes apply to this room only."
      >
        <Disclosure label="Edit questions">
          <QuestionsEditor
            code={code}
            token={token}
            catalog={catalog}
            send={sendGame}
          />
        </Disclosure>
      </Card>
      <Card
        title="Share hosting"
        hint="Log in to host from your own devices. Anyone else with this token can control the show too."
      >
        <Disclosure label="Show token">
          <HostToken token={token} />
        </Disclosure>
      </Card>
      <Card
        title="Photos"
        hint="Delete every selfie from this event. This cannot be undone."
        action={
          <Button
            variant="danger"
            onClick={async () =>
              (await confirm({
                title: "Delete all photos?",
                body: "Every participant selfie from this event is deleted. This cannot be undone.",
                confirmLabel: "Delete photos",
                danger: true,
              })) && void sendEvent("photos", undefined, "DELETE")
            }
          >
            Delete all photos
          </Button>
        }
      />
    </div>
  );
}

function HostToken({ token }: { token: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <code className="flex-1 basis-60 rounded-xl bg-raised p-3 text-sm wrap-anywhere">
        {token}
      </code>
      <Button
        onClick={() =>
          void navigator.clipboard.writeText(token).then(() => setCopied(true))
        }
      >
        {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  );
}
