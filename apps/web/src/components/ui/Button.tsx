import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from "react";
import { cx } from "@/lib/cx";

type Look = {
  /** quiet is the ghost button: no fill until hovered. */
  variant?: "primary" | "secondary" | "danger" | "quiet";
  size?: "md" | "lg";
  block?: boolean;
};

const variants = {
  primary:
    "bg-brand text-white shadow-[0_8px_24px_-8px_rgb(120_86_255/70%)] hover:brightness-110",
  secondary:
    "bg-raised text-white ring-1 ring-inset ring-line hover:brightness-125",
  danger:
    "text-danger ring-1 ring-inset ring-danger/40 hover:bg-danger/10 hover:ring-danger/70",
  quiet: "text-muted hover:bg-white/5 hover:text-white",
};
const sizes = { md: "min-h-11 px-4 text-sm", lg: "min-h-14 px-6 text-base" };

export function buttonClass({
  variant = "secondary",
  size = "md",
  block,
}: Look = {}) {
  return cx(
    "inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap transition duration-150",
    "active:scale-[0.98] motion-reduce:active:scale-100",
    "disabled:pointer-events-none disabled:opacity-40",
    variants[variant],
    sizes[size],
    block && "w-full",
  );
}

export function Button({
  variant,
  size,
  block,
  className,
  type = "button",
  ...props
}: Look & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={cx(buttonClass({ variant, size, block }), className)}
      {...props}
    />
  );
}

export function ButtonLink({
  variant,
  size,
  block,
  className,
  ...props
}: Look & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      className={cx(buttonClass({ variant, size, block }), className)}
      {...props}
    />
  );
}
