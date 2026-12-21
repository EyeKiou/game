import { cx } from "@/lib/cx";

/**
 * The server puts one space between letters and three between words.
 * The TV also gets both languages, separated by " / ": each has its own line.
 */
export function WordPuzzleBoard({
  puzzle = "",
  className = "text-lg",
}: {
  puzzle?: string;
  className?: string;
}) {
  return (
    <div
      className={cx(
        "grid max-w-full gap-3 overflow-x-auto rounded-xl bg-raised px-3 py-5 text-center font-display font-bold",
        className,
      )}
    >
      {puzzle.split(" / ").map((phrase) => (
        <p key={phrase} className="flex flex-wrap justify-center gap-x-[1.5em]">
          {phrase.split("   ").map((word, i) => (
            <span key={i} className="whitespace-nowrap">
              {word}
            </span>
          ))}
        </p>
      ))}
    </div>
  );
}
