/** Party Arena pictures, by file name only: the order must not say who is who. */
export const partyArenaPictures = [
  "105b6b2d58",
  "11efc9097b",
  "195fa7ba26",
  "1a6277b9f8",
  "2233816707",
  "34aa7c55a4",
  "522c506c21",
  "52dddeb795",
  "7d0d66460a",
  "82fe474613",
  "8419901681",
  "9f6ad2c18f",
  "aa92ed4fc3",
  "ac8e8aa581",
  "b29e73176f",
  "b77f7d5f65",
  "c19fbcb267",
  "c84b8803e6",
  "c99b9dca27",
  "cea68644ac",
  "d3b0396a24",
  "d65a155c8c",
  "eb50573f96",
].map((name) => `/games/who-is-it/${name}.webp`);

type Picture = { img: HTMLImageElement; ready: boolean; done: Promise<void> };

/** Holds on to each picture, so the browser can draw it again without asking the server. */
const pictures = new Map<string, Picture>();

export const isPictureReady = (src: string) => !!pictures.get(src)?.ready;

/** Downloads and decodes a picture. Never rejects: a broken picture must not hold up the show. */
export function loadPicture(src: string): Promise<void> {
  const known = pictures.get(src);
  if (known) return known.done;
  const img = new Image();
  img.src = src;
  const picture: Picture = { img, ready: false, done: Promise.resolve() };
  pictures.set(src, picture);
  picture.done = img.decode().then(
    () => {
      picture.ready = true;
    },
    () => {
      // Forget it, so the next question that needs it tries again.
      pictures.delete(src);
    },
  );
  return picture.done;
}

/** Loads pictures in the background, a few at a time to leave room for live updates. */
export async function loadAhead(srcs: string[], atOnce = 3) {
  const queue = [...srcs];
  await Promise.all(
    Array.from({ length: atOnce }, async () => {
      for (let src = queue.shift(); src; src = queue.shift())
        await loadPicture(src);
    }),
  );
}
