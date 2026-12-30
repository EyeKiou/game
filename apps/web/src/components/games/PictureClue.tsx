import { cx } from "@/lib/cx";
import { pictureSrc } from "@/lib/image";

const sizes = {
  phone: { photo: "max-h-64 w-full", symbol: "text-[8rem]" },
  tv: { photo: "max-h-[50vh] max-w-[40vw]", symbol: "text-[min(20vw,32vh)]" },
};

/** The picture players have to name: a photo URL or a single large symbol. */
export function PictureClue({
  image,
  size,
}: {
  image: string;
  size: keyof typeof sizes;
}) {
  const src = pictureSrc(image);
  return src ? (
    <img
      data-clue
      className={cx("mx-auto rounded-2xl object-contain", sizes[size].photo)}
      src={src}
      // Already decoded by usePicturesReady, so draw it in the same frame as the question.
      decoding="sync"
      alt="Picture clue"
    />
  ) : (
    <div
      data-clue
      className={cx("text-center leading-none", sizes[size].symbol)}
    >
      {image}
    </div>
  );
}
