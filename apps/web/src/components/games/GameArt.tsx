import { cx } from "@/lib/cx";

const sizes = {
  sm: "size-11 rounded-lg",
  md: "h-14 w-24 rounded-xl",
  wide: "aspect-video w-full rounded-2xl",
  /** Beside the text on phones, on top of it from tablets up. */
  cover: "size-full sm:aspect-video sm:h-auto",
  /** Covers its positioned parent. */
  fill: "absolute inset-0 size-full",
};

/** The illustration for a game: public/games/<game id>.svg, drawn at 16:9. */
export function GameArt({
  gameId,
  size = "md",
}: {
  gameId: string;
  size?: keyof typeof sizes;
}) {
  return (
    <img
      src={`/games/${gameId}.svg`}
      alt=""
      width={320}
      height={180}
      decoding="async"
      className={cx("shrink-0 object-cover", sizes[size])}
    />
  );
}
