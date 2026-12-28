import { ImageUp, LoaderCircle, RotateCcw, X } from "lucide-react";
import { GameArt } from "@/components/games/GameArt";
import { Button } from "@/components/ui";
import type { Bilingual } from "@/lib/gameContent";
import { BilingualField, usePictureUpload } from "./QuestionForm";

/** What a host can change about a game for one room. */
export type GameLook = {
  title: Bilingual;
  description: Bilingual;
  cover: string;
};

export const MAX_TITLE = 60;
export const MAX_DESCRIPTION = 240;

/** The game's name, description and cover as players and the TV will see them. */
export function GameDetailsForm({
  gameId,
  look,
  original,
  onChange,
}: {
  gameId: string;
  look: GameLook;
  /** The game's own name and description, for "Restore original". */
  original?: GameLook;
  onChange: (look: GameLook) => void;
}) {
  const cover = usePictureUpload(1280, (value) =>
    onChange({ ...look, cover: value }),
  );
  const changed =
    !!original &&
    JSON.stringify({ ...look, cover: look.cover.trim() }) !==
      JSON.stringify(original);
  return (
    <section
      aria-labelledby="game-details-heading"
      className="grid gap-5 rounded-xl bg-raised/60 p-4 ring-1 ring-line sm:p-5"
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3
            id="game-details-heading"
            className="font-display text-base font-semibold"
          >
            Game details
          </h3>
          <p className="mt-0.5 text-sm text-muted">
            The name, description and cover shown on the TV, phones and your
            playlist.
          </p>
        </div>
        {changed && (
          <Button
            variant="quiet"
            onClick={() => original && onChange(original)}
          >
            <RotateCcw size={16} aria-hidden /> Restore original
          </Button>
        )}
      </header>

      <div className="grid gap-5 md:grid-cols-[minmax(0,16rem)_1fr]">
        <div className="grid content-start gap-2">
          <span className="text-sm font-semibold">
            Cover{" "}
            <span className="font-normal text-muted">(16:9 works best)</span>
          </span>
          <button
            type="button"
            onClick={cover.pick}
            disabled={!cover.enabled || cover.busy}
            aria-busy={cover.busy}
            aria-label={
              look.cover ? "Replace cover picture" : "Upload cover picture"
            }
            {...cover.drop}
            className="group relative overflow-hidden rounded-xl ring-1 ring-line transition hover:ring-brand/70 focus-visible:outline-brand"
          >
            <GameArt
              gameId={gameId}
              cover={look.cover || undefined}
              size="wide"
            />
            <span className="absolute inset-0 grid place-items-center bg-canvas/60 opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
              <span className="inline-flex items-center gap-2 text-sm font-semibold">
                <ImageUp size={18} aria-hidden />{" "}
                {look.cover ? "Replace" : "Upload"}
              </span>
            </span>
            {cover.busy && (
              <span className="absolute inset-0 grid place-items-center bg-canvas/60">
                <LoaderCircle
                  className="animate-spin motion-reduce:animate-none"
                  aria-hidden
                />
              </span>
            )}
          </button>
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={!cover.enabled || cover.busy}
              onClick={cover.pick}
            >
              <ImageUp size={16} aria-hidden />{" "}
              {look.cover ? "Replace cover" : "Upload cover"}
            </Button>
            {look.cover && (
              <Button
                variant="quiet"
                onClick={() => onChange({ ...look, cover: "" })}
              >
                <X size={16} aria-hidden /> Use default
              </Button>
            )}
          </div>
          {cover.error && (
            <p role="alert" className="text-sm text-danger">
              {cover.error}
            </p>
          )}
          {cover.fileInput}
        </div>

        <div className="grid content-start gap-5">
          <BilingualField
            label="Game name"
            required
            maxLength={MAX_TITLE}
            value={look.title}
            onChange={(title) => onChange({ ...look, title })}
          />
          <BilingualField
            label="Description"
            multiline
            maxLength={MAX_DESCRIPTION}
            value={look.description}
            onChange={(description) => onChange({ ...look, description })}
          />
        </div>
      </div>
    </section>
  );
}
