import { Check } from "lucide-react";
import { cx } from "@/lib/cx";
import { pictureSrc } from "@/lib/image";

/** One colour per letter, so a glance at the TV finds the same button on the phone. */
const letterTones = [
  "bg-brand text-white",
  "bg-cyan text-canvas",
  "bg-pink-deep text-white",
  "bg-yellow text-canvas",
  "bg-success text-canvas",
  "bg-warning text-canvas",
];

/** A, B, C, D: the same letter and colour on the TV and on every phone. */
export function OptionLetter({
  index,
  plain,
}: {
  index: number;
  /** Drops the colour, for when the whole tile is already lit. */
  plain?: boolean;
}) {
  return (
    <span
      aria-hidden
      className={cx(
        "grid size-[1.9em] shrink-0 place-items-center rounded-lg font-display text-[0.85em] font-bold",
        plain ? "bg-current/10" : letterTones[index % letterTones.length],
      )}
    >
      {String.fromCharCode(65 + index)}
    </span>
  );
}

/**
 * The picture for one answer: a photo URL or a single large emoji.
 * Decorative, because the answer text always sits beside it.
 */
export function OptionPicture({
  image,
  className,
}: {
  image: string;
  className?: string;
}) {
  const src = pictureSrc(image);
  return src ? (
    <img
      aria-hidden
      alt=""
      src={src}
      loading="eager"
      decoding="async"
      className={cx("aspect-square rounded-xl object-cover", className)}
    />
  ) : (
    <span
      aria-hidden
      className={cx(
        "grid aspect-square place-items-center leading-none",
        className,
      )}
    >
      {image}
    </span>
  );
}

export function MultipleChoicePad({
  options,
  images,
  chosen,
  disabled,
  onChoose,
}: {
  options: string[];
  images?: string[];
  chosen?: string;
  disabled?: boolean;
  onChoose: (choice: string) => void;
}) {
  // Pictures switch the pad to a 2x2 grid of big tiles: quicker to spot and tap.
  const pictured = !!images?.some(Boolean);
  return (
    <div className={cx("grid gap-3", pictured && "grid-cols-2")}>
      {options.map((option, i) => (
        <button
          type="button"
          key={option}
          data-choice
          aria-pressed={chosen === option}
          disabled={disabled}
          onClick={() => {
            // A short buzz confirms the tap on phones that support it.
            navigator.vibrate?.(15);
            onChoose(option);
          }}
          className={cx(
            "relative rounded-xl bg-raised font-semibold ring-1 ring-line transition touch-manipulation select-none",
            "hover:ring-brand/60 active:scale-[0.98] motion-reduce:active:scale-100",
            pictured
              ? "flex min-h-36 flex-col items-center justify-center gap-2 p-3 text-center text-base"
              : "flex min-h-[4.5rem] items-center gap-4 px-4 py-3 text-left text-lg",
            chosen === option
              ? "bg-cyan/10 ring-2 ring-cyan"
              : "disabled:opacity-40",
          )}
        >
          {pictured && images?.[i] && (
            <OptionPicture image={images[i]} className="w-16 text-5xl" />
          )}
          <span
            className={cx(
              "flex min-w-0 items-center gap-2",
              !pictured && "gap-4",
            )}
          >
            <OptionLetter index={i} />
            <span className="min-w-0 wrap-break-word">{option}</span>
          </span>
          {chosen === option && (
            <span
              className={cx(
                "grid size-7 animate-pop place-items-center rounded-full bg-cyan text-canvas motion-reduce:animate-none",
                pictured ? "absolute top-2 right-2" : "ml-auto shrink-0",
              )}
              aria-hidden
            >
              <Check size={16} strokeWidth={3} />
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
