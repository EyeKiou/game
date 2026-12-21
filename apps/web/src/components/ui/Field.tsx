import { ChevronDown } from "lucide-react";
import type {
  ComponentPropsWithRef,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { cx } from "@/lib/cx";

const control =
  "min-h-12 w-full rounded-xl border border-line-strong bg-canvas px-4 text-base font-normal text-white placeholder:text-[#8f96b0] transition hover:border-muted focus-visible:border-brand focus-visible:outline-brand disabled:opacity-50";

/** A label wrapped around one control. Use `group` when it holds several buttons. */
export function Field({
  label,
  hint,
  group,
  className,
  children,
}: {
  label: string;
  hint?: string;
  group?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const Tag = group ? "div" : "label";
  return (
    <Tag className={cx("grid gap-1.5 text-sm font-semibold", className)}>
      <span>
        {label}{" "}
        {hint && <span className="font-normal text-muted">({hint})</span>}
      </span>
      {children}
    </Tag>
  );
}

export function Input({
  className,
  ...props
}: ComponentPropsWithRef<"input">) {
  return <input className={cx(control, className)} {...props} />;
}

export function CodeInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Input
      required
      maxLength={6}
      placeholder="ABC123…"
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="characters"
      spellCheck={false}
      className="min-h-14 font-display text-2xl font-bold tracking-[0.2em] uppercase"
      {...props}
    />
  );
}

/** A native select, so phones keep their own picker, with a cleaner face. */
export function Select({
  className,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={cx("relative block", className)}>
      <select
        className={cx(
          control,
          "appearance-none truncate pr-11",
        )}
        {...props}
      />
      <ChevronDown
        size={18}
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-muted"
      />
    </span>
  );
}

export function Textarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(control, "py-3", className)} {...props} />;
}
