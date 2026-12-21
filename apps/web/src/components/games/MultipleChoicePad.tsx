import { cx } from "@/lib/cx";

/** A, B, C, D: the same letter on the TV and on every phone. */
export function OptionLetter({ index }: { index: number }) {
  return (
    <span
      aria-hidden
      className="grid size-[1.9em] shrink-0 place-items-center rounded-lg bg-current/10 font-display text-[0.85em] font-bold"
    >
      {String.fromCharCode(65 + index)}
    </span>
  );
}

export function MultipleChoicePad({
  options,
  chosen,
  disabled,
  onChoose,
}: {
  options: string[];
  chosen?: string;
  disabled?: boolean;
  onChoose: (choice: string) => void;
}) {
  return (
    <div className="grid gap-3">
      {options.map((option, i) => (
        <button
          type="button"
          key={option}
          data-choice
          aria-pressed={chosen === option}
          disabled={disabled}
          onClick={() => onChoose(option)}
          className={cx(
            "flex min-h-16 items-center gap-4 rounded-xl bg-raised px-4 py-3 text-left text-lg font-semibold ring-1 ring-line transition touch-manipulation",
            "hover:ring-brand/60 active:scale-[0.98] motion-reduce:active:scale-100",
            chosen === option
              ? "bg-cyan/10 ring-2 ring-cyan"
              : "disabled:opacity-40",
          )}
        >
          <OptionLetter index={i} />
          <span className="min-w-0 wrap-break-word">{option}</span>
        </button>
      ))}
    </div>
  );
}
