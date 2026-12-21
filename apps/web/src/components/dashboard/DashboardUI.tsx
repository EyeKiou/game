import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui";
import { cx } from "@/lib/cx";
import { type EventStatus, statusLabels } from "@/lib/dashboard";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="grid gap-1.5">
        {eyebrow && (
          <p className="text-xs font-semibold tracking-[0.2em] text-muted uppercase">
            {eyebrow}
          </p>
        )}
        <h1 className="text-3xl sm:text-4xl">{title}</h1>
        {description && (
          <p className="max-w-2xl text-sm text-muted sm:text-base">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

/** A section title inside a page, with an optional link or button on the right. */
export function SectionHeader({
  title,
  action,
}: {
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-lg">{title}</h2>
      {action}
    </div>
  );
}

const statTones = {
  brand: "bg-brand/15 text-brand-soft",
  cyan: "bg-cyan/15 text-cyan",
  pink: "bg-pink/15 text-pink",
  yellow: "bg-yellow/15 text-yellow",
};

export function StatCard({
  label,
  value,
  detail,
  Icon,
  tone = "brand",
}: {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  Icon: LucideIcon;
  tone?: keyof typeof statTones;
}) {
  return (
    <div className="grid gap-3 rounded-2xl bg-panel p-5 ring-1 ring-white/[0.06]">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-muted">{label}</p>
        <span
          aria-hidden
          className={cx(
            "grid size-9 place-items-center rounded-lg",
            statTones[tone],
          )}
        >
          <Icon size={18} />
        </span>
      </div>
      <p className="font-display text-3xl leading-none font-bold tabular-nums">
        {value}
      </p>
      {detail && <p className="text-xs text-muted">{detail}</p>}
    </div>
  );
}

const statusTones = {
  live: "live",
  open: "success",
  ready: "neutral",
  completed: "prize",
  unknown: "warning",
} as const;

export function StatusBadge({ status }: { status: EventStatus }) {
  return (
    <Badge tone={statusTones[status]}>
      {status === "live" && (
        <span
          aria-hidden
          className="size-1.5 animate-pulse rounded-full bg-pink motion-reduce:animate-none"
        />
      )}
      {statusLabels[status]}
    </Badge>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cx(
        "animate-pulse rounded-2xl bg-panel motion-reduce:animate-none",
        className,
      )}
    />
  );
}

/** Loading placeholder for a page, announced once to screen readers. */
export function LoadingGrid({ rows = 3 }: { rows?: number }) {
  return (
    <div className="grid gap-4" role="status">
      <span className="sr-only">Loading…</span>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-28" />
      ))}
    </div>
  );
}

const numberFormat = new Intl.NumberFormat("en-GB");

/** Horizontal bars, for comparing a few values at a glance. */
export function BarList({
  rows,
  unit,
}: {
  /** id keeps rows apart when two labels match, such as events with the same name. */
  rows: Array<{ id?: string; label: string; value: number; href?: string }>;
  unit: string;
}) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <ul className="grid gap-3">
      {rows.map((row) => (
        <li key={row.id ?? row.label} className="grid gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-semibold">{row.label}</span>
            <span className="shrink-0 text-muted tabular-nums">
              {numberFormat.format(row.value)} {unit}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-canvas">
            <div
              className="h-full rounded-full bg-signature"
              style={{ width: `${(row.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
