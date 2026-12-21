import { CircleAlert, X } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { Button } from "./Button";

const badgeTones = {
  neutral: "bg-raised text-white ring-1 ring-inset ring-line",
  brand: "bg-brand/15 text-brand-soft",
  live: "bg-pink/15 text-pink",
  prize: "bg-yellow/15 text-yellow",
  success: "bg-success/15 text-success",
  warning: "bg-warning/15 text-warning",
  danger: "bg-danger/15 text-danger",
};

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: keyof typeof badgeTones;
  children: ReactNode;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        badgeTones[tone],
      )}
    >
      {children}
    </span>
  );
}

export function Notice({
  title,
  children,
}: {
  title?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div
      role="status"
      className="rounded-xl bg-raised px-4 py-3 ring-1 ring-inset ring-line"
    >
      {title && <p className="font-semibold">{title}</p>}
      {children && <div className="text-sm text-muted">{children}</div>}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
      {children}
    </p>
  );
}

export function ErrorText({ children }: { children?: ReactNode }) {
  return children ? (
    <p role="alert" className="flex items-start gap-2 text-sm text-danger">
      <CircleAlert size={16} className="mt-0.5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  ) : null;
}

/** Green and pulsing when connected, amber when the connection drops. */
export function LiveDot({ on }: { on: boolean }) {
  return (
    <span className="relative inline-flex size-2" aria-hidden>
      {on && (
        <span className="absolute inset-0 animate-ping rounded-full bg-success/60 motion-reduce:hidden" />
      )}
      <span
        className={cx(
          "relative inline-block size-2 rounded-full",
          on ? "bg-success" : "bg-warning",
        )}
      />
    </span>
  );
}

export function Toast({
  message,
  onClose,
}: {
  message: string;
  onClose: () => void;
}) {
  // The live region stays mounted (and out of flow), so screen readers announce each new message.
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-20 z-30 flex justify-center sm:bottom-6"
    >
      {message && (
        <div className="pointer-events-auto flex w-fit max-w-lg animate-rise items-center gap-3 rounded-xl bg-navy py-2 pr-2 pl-4 shadow-bar ring-1 ring-danger/40 motion-reduce:animate-none">
          <CircleAlert size={18} className="shrink-0 text-danger" aria-hidden />
          <span className="min-w-0 text-sm">{message}</span>
          <Button variant="quiet" aria-label="Dismiss message" onClick={onClose}>
            <X size={18} aria-hidden />
          </Button>
        </div>
      )}
    </div>
  );
}
