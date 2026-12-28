import { ORIGIN } from "./api";

/** Shrinks a photo to at most 300px before upload. */
export async function compressPhoto(file: File) {
  const img = new Image();
  img.src = URL.createObjectURL(file);
  try {
    await img.decode();
    const scale = Math.min(1, 300 / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.78);
  } finally {
    URL.revokeObjectURL(img.src);
  }
}

/**
 * Where a question or answer picture loads from, or null when it is an emoji.
 * Uploaded pictures are stored as /api/... links, like selfies, so the API host goes in front.
 */
export function pictureSrc(image: string): string | null {
  const value = image.trim();
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith("/api/")) return `${ORIGIN}${value}`;
  // Pictures that ship with the web app, in public/games.
  if (value.startsWith("/games/")) return value;
  return null;
}

/** Stays under the API's 375 KB picture limit with room to spare. */
const MAX_DATA_URL = 480_000;

/**
 * Turns any picture the browser can open (PNG, JPEG, GIF, WebP, AVIF, SVG, BMP, …)
 * into a compact WebP, or JPEG where WebP cannot be written, at most `maxSide` pixels.
 * Animated GIFs keep their first frame.
 */
export async function prepareQuestionImage(file: File, maxSide: number) {
  if (file.type && !file.type.startsWith("image/"))
    throw new Error("Choose an image file, such as PNG, JPEG or WebP.");
  const img = new Image();
  img.src = URL.createObjectURL(file);
  try {
    try {
      await img.decode();
    } catch {
      throw new Error(
        "This browser cannot open that picture. Try saving it as PNG or JPEG first.",
      );
    }
    // SVGs without a set size report 0 × 0.
    const width = img.naturalWidth || maxSide;
    const height = img.naturalHeight || maxSide;
    let side = maxSide;
    for (
      let attempt = 0;
      attempt < 4;
      attempt++, side = Math.round(side * 0.75)
    ) {
      const scale = Math.min(1, side / Math.max(width, height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      canvas
        .getContext("2d")!
        .drawImage(img, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.86, 0.72, 0.58]) {
        let data = canvas.toDataURL("image/webp", quality);
        // Browsers that cannot write WebP hand back PNG instead.
        if (!data.startsWith("data:image/webp"))
          data = canvas.toDataURL("image/jpeg", quality);
        if (data.length <= MAX_DATA_URL) return data;
      }
    }
    throw new Error(
      "That picture is too detailed to shrink. Try a smaller one.",
    );
  } finally {
    URL.revokeObjectURL(img.src);
  }
}
