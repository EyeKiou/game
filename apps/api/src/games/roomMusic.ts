import type { RoomMusic } from "@gameon/types";

/**
 * The host's own song for the room. A request may be only so large, so the browser sends it
 * in parts. They live in the photos table, under keys no participant id can take.
 */
export const MAX_MUSIC_PARTS = 32;
const MAX_PART_CHARS = 500_000;

export const musicKey = (id: string, part: number) => `music-${id}-${part}`;

export const isPart = (part: unknown): part is number =>
  Number.isInteger(part) && Number(part) >= 0 && Number(part) < MAX_MUSIC_PARTS;

export const validPart = (data: unknown): data is string =>
  typeof data === "string" && data.length > 0 && data.length <= MAX_PART_CHARS && /^[A-Za-z0-9+/]+={0,2}$/.test(data);

export const isAudio = (type: unknown): type is string =>
  typeof type === "string" && /^audio\/[a-z0-9.+-]{1,40}$/.test(type);

/** The settings after a change by the host. Anything that makes no sense is ignored. */
export function changeMusic(music: RoomMusic, input: Record<string, unknown>): RoomMusic {
  const { playing, volume, duringGames } = input;
  return {
    ...music,
    ...(typeof playing === "boolean" ? { playing } : {}),
    ...(typeof duringGames === "boolean" ? { duringGames } : {}),
    ...(typeof volume === "number" && Number.isFinite(volume) ? { volume: Math.min(1, Math.max(0, volume)) } : {}),
  };
}
