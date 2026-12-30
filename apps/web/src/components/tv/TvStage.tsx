import { MysteryCurtainGrid } from "@/components/games/MysteryCurtainGrid";
import { PictureClue } from "@/components/games/PictureClue";
import { QuestionLoading } from "@/components/games/QuestionLoading";
import { WordPuzzleBoard } from "@/components/games/WordPuzzleBoard";
import {
  OptionLetter,
  OptionPicture,
} from "@/components/games/MultipleChoicePad";
import { usePicturesReady } from "@/hooks/usePicturesReady";
import { cx } from "@/lib/cx";
import type { PublicModuleView } from "@gameon/types";

/** The question on the TV, with the picture beside it when there is one. */
export function TvStage({ view }: { view: PublicModuleView }) {
  const picturesReady = usePicturesReady(view);
  if (!picturesReady) return <QuestionLoading size="tv" />;
  // With options on screen the right one lights up; otherwise the answer gets its own panel.
  const revealsOption = !!view.reveal && !!view.options?.includes(view.reveal);
  return (
    <div
      className={cx(
        "my-auto grid items-center gap-[3vw]",
        view.image && "md:grid-cols-[auto_1fr]",
      )}
    >
      {view.image && <PictureClue image={view.image} size="tv" />}
      <div className="grid gap-[1.6vw]">
        {view.prompt && (
          <div>
            <h1
              className={cx(
                "text-balance",
                view.image && view.options ? "text-tv-md" : "text-tv-lg",
              )}
            >
              {view.prompt}
            </h1>
            <p className="mt-2 text-tv-sm text-muted">{view.promptEl}</p>
          </div>
        )}
        {view.hint && (
          <p className="text-tv-sm">
            {view.hint}
            <br />
            <span className="text-muted">{view.hintEl}</span>
          </p>
        )}
        {view.options && (
          <ul
            className={cx(
              "grid gap-4",
              view.image ? "grid-cols-2" : "grid-cols-2 xl:grid-cols-4",
            )}
          >
            {view.options.map((option, i) => (
              <li
                key={option}
                className={cx(
                  "flex items-center gap-[0.8vw] rounded-2xl px-6 py-4 text-tv-sm ring-1 transition duration-500",
                  !revealsOption && "bg-panel ring-line",
                  revealsOption &&
                    (option === view.reveal
                      ? "scale-[1.03] bg-yellow text-canvas ring-yellow motion-reduce:scale-100"
                      : "bg-panel opacity-35 ring-line"),
                )}
              >
                {view.optionImages?.[i] && (
                  <OptionPicture
                    image={view.optionImages[i]}
                    className="w-[4.5vw] shrink-0 text-[3.6vw]"
                  />
                )}
                <OptionLetter index={i} plain={revealsOption} />
                <div className="min-w-0">
                  <b>{option}</b>
                  {view.optionsEl?.[i] !== option && (
                    <div className="opacity-70">{view.optionsEl?.[i]}</div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {view.puzzle && !view.reveal && (
          <WordPuzzleBoard puzzle={view.puzzle} className="text-tv-md" />
        )}
        {view.boxes && <MysteryCurtainGrid boxes={view.boxes} />}
        {view.reveal && !revealsOption && (
          <p className="animate-pop rounded-2xl bg-yellow px-6 py-4 text-center font-display text-tv-lg font-bold text-canvas shadow-[0_0_60px_rgb(255_216_77/35%)] motion-reduce:animate-none">
            {view.reveal}
            {view.revealEl && view.revealEl !== view.reveal && (
              <span className="block text-tv-md font-semibold">
                {view.revealEl}
              </span>
            )}
          </p>
        )}
      </div>
    </div>
  );
}
