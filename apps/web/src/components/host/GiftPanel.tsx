import { Gift, UserRoundPlus } from "lucide-react";
import { useState } from "react";
import { Button, Field, Notice, Select } from "@/components/ui";
import type { ContentItem } from "@/lib/gameContent";
import type { GiftView, Participant, PublicModuleView } from "@gameon/types";

/** Runs Mystery Gifts: open the chosen box, see the prize, then call the next player. */
export function GiftPanel({
  gift,
  boxes,
  items,
  order,
  players,
  playing,
  onAction,
}: {
  gift: GiftView;
  boxes: NonNullable<PublicModuleView["boxes"]>;
  items: ContentItem[];
  /** Which item each box holds. */
  order?: number[];
  /** Everyone who may be called up. */
  players: Participant[];
  /** False once the round is over. */
  playing: boolean;
  onAction: (action: string, payload: object) => void;
}) {
  const [nextId, setNextId] = useState("");
  const picked = boxes.find((box) => box.selected);
  const pending = picked && !picked.claimed ? picked : undefined;
  const prize =
    picked && items[order?.[Number(picked.id) - 1] ?? Number(picked.id) - 1];
  const left = boxes.filter((box) => !box.claimed).length;
  const finished = left === 0;
  const others = players.filter((p) => p.id !== gift.pickerId);
  // Someone chosen earlier may have left since.
  const chosenNext = others.some((p) => p.id === nextId) ? nextId : "";
  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted" role="status">
        {finished ? (
          "Every box is open. The game ends by itself."
        ) : pending ? (
          <>
            <b className="text-white">{gift.pickerName}</b> picked box{" "}
            {pending.id}.
          </>
        ) : gift.done ? (
          `${left} ${left === 1 ? "box" : "boxes"} left. Call the next player, or end the round.`
        ) : (
          <>
            Waiting for <b className="text-white">{gift.pickerName}</b> to pick
            a box{gift.again && " again"}.
          </>
        )}
      </p>
      {picked && prize?.reward && (
        <Notice
          title={`Box ${picked.id}: ${prize.reward.en} / ${prize.reward.el}`}
        >
          {pending
            ? "Only you can see this until you open the box."
            : prize.again
              ? `${gift.pickerName} picks again.`
              : prize.value
                ? `${gift.pickerName} got ${prize.value} points automatically.`
                : `Won by ${gift.pickerName}.`}
        </Notice>
      )}
      {playing && !finished && (
        <>
          <Button
            variant={gift.done ? "secondary" : "primary"}
            size="lg"
            disabled={!pending}
            onClick={() =>
              pending && onAction("reveal-box", { boxId: pending.id })
            }
          >
            <Gift size={20} aria-hidden />
            {pending ? `Open box ${pending.id}` : "Open the box"}
          </Button>
          <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
            <Field label="Who picks next">
              <Select
                value={chosenNext}
                onChange={(e) => setNextId(e.target.value)}
              >
                <option value="">Next in turn</option>
                {others.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.firstName}
                  </option>
                ))}
              </Select>
            </Field>
            <Button
              variant={gift.done ? "primary" : "secondary"}
              disabled={!!pending}
              onClick={() => {
                onAction("next-player", {
                  step: gift.step,
                  participantId: chosenNext || undefined,
                });
                setNextId("");
              }}
            >
              <UserRoundPlus size={18} aria-hidden /> Next player
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
