import { request } from "./api";

export const MAX_SONG_MB = 10;
/** Every piece has to fit in one request once it is written as text. */
const PART_BYTES = 360_000;

const typesByEnding: Record<string, string> = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  aac: "audio/aac",
  ogg: "audio/ogg",
  wav: "audio/wav",
};

/** The audio type of a file, or undefined when it is not a song. Some systems leave it out. */
export function songType({ name, type }: { name: string; type: string }) {
  if (type.startsWith("audio/")) return type.split(";")[0]!.toLowerCase();
  return typesByEnding[name.split(".").pop()?.toLowerCase() ?? ""];
}

function toBase64(bytes: Uint8Array) {
  let text = "";
  // In steps, because a function takes only so many arguments.
  for (let i = 0; i < bytes.length; i += 8192)
    text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(text);
}

/** Sends the song in pieces and returns what the room needs to play it. */
export async function uploadSong(
  code: string,
  token: string,
  file: File,
  onProgress: (done: number) => void,
) {
  const type = songType(file);
  if (!type) throw new Error("Choose an audio file, such as an MP3.");
  if (!file.size) throw new Error("That file is empty.");
  if (file.size > MAX_SONG_MB * 1_000_000)
    throw new Error(`Choose a song under ${MAX_SONG_MB} MB.`);
  const parts = Math.ceil(file.size / PART_BYTES);
  let id: string | undefined;
  for (let part = 0; part < parts; part++) {
    const piece = file.slice(part * PART_BYTES, (part + 1) * PART_BYTES);
    const data = toBase64(new Uint8Array(await piece.arrayBuffer()));
    const saved = await request<{ id: string }>(`/games/${code}/music/parts`, {
      method: "POST",
      headers: { "x-host-token": token },
      body: JSON.stringify({ id, part, data }),
    });
    id = saved.id;
    onProgress((part + 1) / parts);
  }
  return { id, type, parts, name: file.name.replace(/\.[^.]+$/, "") };
}
