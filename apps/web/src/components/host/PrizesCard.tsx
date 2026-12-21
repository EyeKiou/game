import { LoaderCircle } from "lucide-react";
import { type FormEvent, useRef, useState } from "react";
import {
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  List,
  ListRow,
  Select,
  useConfirm,
} from "@/components/ui";
import type { Send } from "@/hooks/useHostRoom";
import type { GameHostState } from "@gameon/types";

/** Ideas to start from. Tapping one only fills the form; the host still adds it. */
const suggestions = [
  { name: "Golden Microphone Trophy", points: 50 },
  { name: "Weekend Spa Voucher", points: 100 },
  { name: "Dinner for Two", points: 75 },
  { name: "Extra Day Off", points: 150 },
  { name: "Mystery Gift Box", points: 25 },
  { name: "Wireless Earbuds", points: 80 },
  { name: "Champagne Bottle", points: 40 },
  { name: "Cinema Tickets for Two", points: 30 },
];

export function PrizesCard({
  game,
  send,
}: {
  game: GameHostState;
  send: Send;
}) {
  const employees = game.participantPrivateState.filter(
    (p) => p.category === "EMPLOYEE",
  );
  const { confirm, dialog } = useConfirm();
  const [adding, setAdding] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const pointsRef = useRef<HTMLInputElement>(null);
  const taken = new Set(game.prizes.map((p) => p.name.toLowerCase()));
  const ideas = suggestions.filter((s) => !taken.has(s.name.toLowerCase()));
  function suggest({ name, points }: (typeof suggestions)[number]) {
    if (nameRef.current) nameRef.current.value = name;
    if (pointsRef.current) pointsRef.current.value = String(points);
    nameRef.current?.focus();
  }
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setAdding(true);
    const added = await send("prizes", {
      action: "add",
      name: data.get("name"),
      bonusPoints: Number(data.get("points")),
    });
    setAdding(false);
    if (added) form.reset();
  }
  return (
    <Card title="Prizes">
      {dialog}
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => void add(e)}
      >
        <Field label="Prize name" className="flex-1 basis-48">
          <Input
            ref={nameRef}
            name="name"
            required
            maxLength={100}
            autoComplete="off"
            placeholder="e.g. Weekend Spa Voucher…"
          />
        </Field>
        <Field label="Bonus points" className="w-28">
          <Input
            ref={pointsRef}
            name="points"
            type="number"
            inputMode="numeric"
            min={0}
            defaultValue={0}
          />
        </Field>
        <Button
          type="submit"
          className="min-h-12"
          disabled={adding}
          aria-busy={adding}
        >
          {adding && (
            <LoaderCircle
              size={18}
              className="animate-spin motion-reduce:animate-none"
              aria-hidden
            />
          )}
          Add prize
        </Button>
      </form>
      {ideas.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-muted">Ideas:</span>
          {ideas.map((idea) => (
            <button
              type="button"
              key={idea.name}
              onClick={() => suggest(idea)}
              className="rounded-full bg-yellow/10 px-3 py-1 text-xs font-semibold text-yellow ring-1 ring-yellow/30 transition hover:bg-yellow/20"
            >
              {idea.name}
            </button>
          ))}
        </div>
      )}
      {game.prizes.length === 0 ? (
        <EmptyState>No prizes yet.</EmptyState>
      ) : (
        <List>
          {game.prizes.map((prize) => {
            const winner = employees.find((p) => p.id === prize.awardedTo);
            return (
              <ListRow
                key={prize.id}
                title={prize.name}
                meta={[
                  prize.bonusPoints > 0 && `+${prize.bonusPoints} points`,
                  winner && `Won by ${winner.firstName}`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                actions={
                  <>
                    <Select
                      className="w-44"
                      aria-label={`Winner of ${prize.name}`}
                      value={prize.awardedTo ?? ""}
                      onChange={(e) =>
                        void send("prizes", {
                          action: "award",
                          id: prize.id,
                          participantId: e.target.value,
                        })
                      }
                    >
                      <option value="" disabled>
                        Choose winner
                      </option>
                      {employees.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.firstName}
                        </option>
                      ))}
                    </Select>
                    <Button
                      variant="quiet"
                      onClick={async () =>
                        (await confirm({
                          title: `Remove ${prize.name}?`,
                          body: winner
                            ? `${winner.firstName} no longer has this prize.`
                            : "You can add it again later.",
                          confirmLabel: "Remove prize",
                          danger: true,
                        })) &&
                        void send("prizes", { action: "remove", id: prize.id })
                      }
                    >
                      Remove
                    </Button>
                  </>
                }
              />
            );
          })}
        </List>
      )}
    </Card>
  );
}
