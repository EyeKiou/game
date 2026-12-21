import type { ButtonHTMLAttributes } from "react";

export function BuzzerPad(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className="mx-auto size-44 rounded-full border-8 border-pink bg-pink-deep font-display text-3xl font-bold tracking-wider shadow-[0_0_48px_rgb(255_79_163/45%)] touch-manipulation transition select-none active:scale-95 disabled:opacity-40 disabled:shadow-none motion-reduce:active:scale-100"
      {...props}
    >
      BUZZ!
    </button>
  );
}
