import { useEffect, useState } from "react";
import type { PublicModuleView } from "@gameon/types";
import { pictureSrc } from "@/lib/image";
import {
  isPictureReady,
  loadAhead,
  loadPicture,
  partyArenaPictures,
} from "@/lib/pictures";

/** The clock is already running, so a slow connection never hides a question longer than this. */
const MAX_WAIT_MS = 2500;

/**
 * True once every picture of the question can be drawn, so the question, its picture
 * and the answers appear together. Call it before the round too: that gives it a head start.
 */
export function usePicturesReady(
  view: Pick<PublicModuleView, "image" | "optionImages">,
): boolean {
  const srcs = [view.image, ...(view.optionImages ?? [])].flatMap(
    (image) => (image && pictureSrc(image)) || [],
  );
  const key = srcs.join("\n");
  const [released, setReleased] = useState("");

  useEffect(() => {
    if (!key) return;
    let current = true;
    const release = () => {
      if (current) setReleased(key);
    };
    const timer = window.setTimeout(release, MAX_WAIT_MS);
    const wanted = key.split("\n");
    void Promise.all(wanted.map(loadPicture)).then(() => {
      release();
      // This question comes first; the rest of the game follows in the background.
      if (wanted.some((src) => partyArenaPictures.includes(src)))
        void loadAhead(partyArenaPictures);
    });
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [key]);

  return released === key || srcs.every(isPictureReady);
}
