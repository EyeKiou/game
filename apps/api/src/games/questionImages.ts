/**
 * Pictures hosts upload for questions and answers. They live in the photos table
 * beside player selfies, under a key no participant id can take, and are served by link.
 * The browser converts any image the host picks (PNG, JPEG, GIF, WebP, AVIF, SVG, …)
 * into one of these three formats before upload.
 */
export const IMAGE_KEY_PREFIX = "image-";
export const MAX_IMAGE_CHARS = 500_000;

const dataUrl = /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** The data URL when it is an acceptable picture, otherwise undefined. */
export function validImage(value: unknown): string | undefined {
  return typeof value === "string" &&
    value.length <= MAX_IMAGE_CHARS &&
    dataUrl.test(value)
    ? value
    : undefined;
}

export function isImageId(id: unknown): id is string {
  return typeof id === "string" && uuid.test(id);
}

export function imageKey(id: string) {
  return `${IMAGE_KEY_PREFIX}${id}`;
}

/** Relative, like selfie links: the web app puts the API host in front. */
export function imagePath(code: string, id: string) {
  return `/api/games/${encodeURIComponent(code)}/images/${id}`;
}

/** Splits a stored data URL into what the response needs. */
export function decodeImage(stored: string) {
  const [meta = "", data = ""] = stored.split(",");
  return {
    mime: meta.match(/^data:(image\/(?:jpeg|webp|png));base64$/)?.[1] ?? "image/jpeg",
    data: Buffer.from(data, "base64"),
  };
}
