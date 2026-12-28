import { Hourglass, Megaphone } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

const tones = {
  /** Waiting on the host: calm, with a slow hourglass. */
  wait: {
    box: "bg-warning/10 ring-warning/40",
    icon: "bg-warning/20 text-warning",
    Icon: Hourglass,
  },
  /** Out of this round, still part of the show. */
  out: {
    box: "bg-pink/10 ring-pink/40",
    icon: "bg-pink/20 text-pink",
    Icon: Megaphone,
  },
};

/** One line of news about the player's own status, shown above the game. */
export function StatusBanner({
  tone,
  title,
  children,
}: {
  tone: keyof typeof tones;
  title: string;
  children?: ReactNode;
}) {
  const { box, icon, Icon } = tones[tone];
  return (
    <div
      role="status"
      className={cx(
        "flex animate-rise items-center gap-4 rounded-2xl p-4 ring-1 motion-reduce:animate-none",
        box,
      )}
    >
      <span
        className={cx(
          "grid size-12 shrink-0 place-items-center rounded-xl",
          icon,
        )}
      >
        <Icon
          size={22}
          aria-hidden
          className={
            tone === "wait"
              ? "animate-[spin_3s_ease-in-out_infinite] motion-reduce:animate-none"
              : undefined
          }
        />
      </span>
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        {children && <p className="text-sm text-muted">{children}</p>}
      </div>
    </div>
  );
}
