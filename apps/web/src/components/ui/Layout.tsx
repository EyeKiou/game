import { Play } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

/** The GAMEON mark and wordmark. Sized by font size, so it scales from phone to TV. */
export function Brand({ className = "text-xl" }: { className?: string }) {
  return (
    <div
      className={cx(
        "inline-flex items-center gap-[0.4em] font-display font-bold tracking-wider",
        className,
      )}
    >
      <span
        aria-hidden
        className="grid size-[1.35em] place-items-center rounded-[0.35em] bg-signature shadow-glow"
      >
        <Play className="size-[0.7em] translate-x-[0.04em] fill-white" />
      </span>
      <span>
        GAME<span className="text-cyan">ON</span>
      </span>
    </div>
  );
}

/** First focusable element on a page: jumps keyboard users past the header to #main. */
export function SkipLink() {
  return (
    <a
      href="#main"
      className="fixed top-3 left-3 z-50 -translate-y-[200%] rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white shadow-bar transition-transform focus:translate-y-0"
    >
      Skip to content
    </a>
  );
}

const widths = { phone: "max-w-lg", medium: "max-w-5xl", wide: "max-w-6xl" };

export function Page({
  width,
  aside,
  children,
}: {
  width: keyof typeof widths;
  /** Shown next to the logo. */
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-stage">
      <SkipLink />
      {/* Not sticky: the host keeps its show controls pinned instead. */}
      <header className="border-b border-line/70 bg-navy/85">
        <div
          className={cx(
            "mx-auto flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 sm:px-6",
            widths[width],
          )}
        >
          <Brand />
          {aside}
        </div>
      </header>
      <main
        id="main"
        tabIndex={-1}
        className={cx(
          "outline-none",
          "mx-auto grid gap-5 px-4 pt-6 pb-28 sm:px-6 sm:pt-8",
          widths[width],
        )}
      >
        {children}
      </main>
    </div>
  );
}

export function RoomCode({
  code,
  className,
}: {
  code: string;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "font-display font-bold tracking-[0.14em] text-cyan tabular-nums",
        className,
      )}
    >
      {code}
    </span>
  );
}
