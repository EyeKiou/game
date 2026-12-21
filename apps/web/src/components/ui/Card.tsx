import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

export function Card({
  title,
  hint,
  action,
  className,
  children,
}: {
  title?: ReactNode;
  hint?: ReactNode;
  action?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <section
      className={cx(
        "grid gap-4 rounded-2xl bg-panel p-5 ring-1 sm:p-6",
        // A caller's ring colour replaces the default hairline.
        className?.includes("ring-") ? undefined : "ring-white/[0.06]",
        className,
      )}
    >
      {(title || action) && (
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="text-lg sm:text-xl">{title}</h2>}
            {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
