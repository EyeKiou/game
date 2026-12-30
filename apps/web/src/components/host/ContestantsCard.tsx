import { Shuffle } from "lucide-react";
import { useState } from "react";
import {
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Notice,
  Select,
} from "@/components/ui";
import type { Send } from "@/hooks/useHostRoom";
import { cx } from "@/lib/cx";
import { gameGuide } from "@/lib/gameGuide";
import { selectionModes } from "@/lib/games";
import type {
  GameHostState,
  GameModuleMetadata,
  Participant,
  SelectionMode,
} from "@gameon/types";

/** Mount with a key per game so each one starts with its own format. */
export function ContestantsCard({
  game,
  current,
  people,
  send,
}: {
  game: GameHostState;
  current: GameModuleMetadata;
  people: Participant[];
  send: Send;
}) {
  const modes = selectionModes(current);
  const [mode, setMode] = useState<SelectionMode>(modes[0]!.value);
  const [count, setCount] = useState(Math.min(4, current.maxPlayers));
  const [teams, setTeams] = useState(2);
  const [manualIds, setManualIds] = useState<string[]>([]);

  // Same rule as the server: the comeback game is only for eliminated players.
  const comeback = current.id === "comeback-challenge";
  const eligible = people.filter(
    (p) =>
      p.category === "EMPLOYEE" &&
      p.status === "APPROVED" &&
      p.connected &&
      p.competitionStatus === (comeback ? "ELIMINATED" : "ACTIVE"),
  );
  const picked = eligible.filter((p) => manualIds.includes(p.id));
  const chosen =
    game.state === "CONTESTANT_SELECTION" && game.spotlight.active
      ? game.selectedPlayers
      : [];
  const applied =
    picked.length === chosen.length &&
    picked.every((p) => chosen.some((c) => c.id === p.id));
  const sameLanguage = current.languageCompatibility === "same_language_only";

  if (!eligible.length)
    return (
      <Card title="Who plays?">
        <EmptyState>
          {comeback
            ? "Nobody is eliminated right now. Eliminate someone in Players, or skip this game."
            : "Nobody can play yet. Approve employees in Players."}
        </EmptyState>
      </Card>
    );

  const toggle = (id: string) =>
    setManualIds((ids) =>
      ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id],
    );

  return (
    <Card
      title="Who plays?"
      hint={
        sameLanguage
          ? "Contestants need to share a language in this game."
          : undefined
      }
    >
      {chosen.length > 0 && (
        <Notice title={chosen.map((p) => p.firstName).join(", ")}>
          Selected and on the TV
        </Notice>
      )}
      {current.equipment && (
        <Notice title="Before you start">
          <p>You need: {current.equipment.en.join(", ")}.</p>
          <ul className="mt-2 grid list-disc gap-1 pl-5">
            {gameGuide[current.id]?.prepare.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
        </Notice>
      )}
      <div className="flex flex-wrap items-end gap-3">
        {modes.length > 1 && (
          <Field label="Format" className="flex-1 basis-44">
            <Select
              value={mode}
              onChange={(e) => setMode(e.target.value as SelectionMode)}
            >
              {modes.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
        )}
        {mode === "MULTI" && (
          <Field label="Players" className="w-24">
            <Input
              type="number"
              inputMode="numeric"
              min={current.minPlayers}
              max={Math.min(20, current.maxPlayers)}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            />
          </Field>
        )}
        {mode === "TEAMS" && current.id !== "ping-pong-football" && (
          <Field label="Teams" className="w-24">
            <Input
              type="number"
              inputMode="numeric"
              min={2}
              max={10}
              value={teams}
              onChange={(e) => setTeams(Number(e.target.value))}
            />
          </Field>
        )}
        <Button
          className="min-h-12"
          variant={chosen.length ? "secondary" : "primary"}
          onClick={() => void send("selection", { mode, teams, count })}
        >
          <Shuffle size={18} aria-hidden />
          {chosen.length ? "Pick again" : "Pick at random"}
        </Button>
      </div>
      <Field label="Or choose them yourself" group>
        <div className="flex flex-wrap gap-2">
          {eligible.map((p) => {
            const on = manualIds.includes(p.id);
            return (
              <button
                type="button"
                key={p.id}
                data-pick
                aria-pressed={on}
                onClick={() => toggle(p.id)}
                className={cx(
                  "min-h-11 rounded-full px-4 text-base",
                  on ? "bg-cyan text-canvas" : "bg-raised",
                )}
              >
                {p.firstName}{" "}
                <span className="text-sm font-normal opacity-70">
                  {p.language.toUpperCase()}
                </span>
              </button>
            );
          })}
        </div>
      </Field>
      {picked.length > 0 && !applied && (
        <Button
          variant="primary"
          className="justify-self-start"
          onClick={() =>
            void send("selection", {
              mode,
              teams,
              manualIds: picked.map((p) => p.id),
              language: picked[0]!.language,
            })
          }
        >
          Use{" "}
          {picked.length === 1
            ? "this player"
            : `these ${picked.length} players`}
        </Button>
      )}
    </Card>
  );
}
