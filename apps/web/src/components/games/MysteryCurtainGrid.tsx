import { Check } from "lucide-react";
import { cx } from "@/lib/cx";
import type { PublicModuleView } from "@gameon/types";

type Box = NonNullable<PublicModuleView["boxes"]>[number];

/** Without onSelect the boxes are for display only, as on the TV. */
export function MysteryCurtainGrid({
  boxes,
  disabled,
  onSelect,
}: {
  boxes: Box[];
  disabled?: boolean;
  onSelect?: (id: string) => void;
}) {
  const Tag = onSelect ? "button" : "div";
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-3">
      {boxes.map((box) => (
        <Tag
          key={box.id}
          data-box={box.id}
          type={onSelect ? "button" : undefined}
          aria-pressed={onSelect ? !!box.selected : undefined}
          disabled={onSelect ? disabled || box.claimed : undefined}
          onClick={onSelect && (() => onSelect(box.id))}
          className={cx(
            "grid min-h-28 touch-manipulation place-items-center rounded-xl bg-raised text-3xl font-bold",
            box.claimed && "opacity-40",
            box.selected && "ring-2 ring-cyan",
          )}
        >
          {box.claimed ? (
            <>
              <Check aria-hidden />
              <span className="sr-only">Opened</span>
            </>
          ) : (
            box.label
          )}
        </Tag>
      ))}
    </div>
  );
}
