import { afterEach, expect, test, vi } from "vitest";
import { MAX_SONG_MB, songType, uploadSong } from "./uploadSong";

afterEach(() => vi.unstubAllGlobals());

test("knows a song by its type, or by its ending when the type is missing", () => {
  expect(songType({ name: "a.mp3", type: "audio/mpeg" })).toBe("audio/mpeg");
  expect(songType({ name: "Party.M4A", type: "" })).toBe("audio/mp4");
  expect(songType({ name: "photo.png", type: "image/png" })).toBeUndefined();
});

test("sends a song in pieces that fit in a request, and in order", async () => {
  const bytes = Uint8Array.from({ length: 800_000 }, (_, i) => i % 251);
  const sent: Array<{ id?: string; part: number; data: string }> = [];
  vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
    expect((init.body as string).length).toBeLessThan(512 * 1024);
    sent.push(JSON.parse(init.body as string));
    return Response.json({ id: "song" });
  });
  const progress: number[] = [];
  const file = new File([bytes], "My song.mp3", { type: "audio/mpeg" });
  expect(await uploadSong("ROOM", "t", file, (n) => progress.push(n))).toEqual({
    id: "song",
    type: "audio/mpeg",
    parts: 3,
    name: "My song",
  });
  expect(sent.map((s) => [s.id, s.part])).toEqual([
    [undefined, 0],
    ["song", 1],
    ["song", 2],
  ]);
  expect(
    Buffer.concat(sent.map((s) => Buffer.from(s.data, "base64"))).equals(
      Buffer.from(bytes),
    ),
  ).toBe(true);
  expect(progress.at(-1)).toBe(1);
});

test("refuses other files and songs that are too big", async () => {
  const send = (file: File) => uploadSong("ROOM", "t", file, () => {});
  await expect(send(new File(["x"], "a.pdf"))).rejects.toThrow("audio file");
  const big = new File([new Uint8Array(MAX_SONG_MB * 1_000_000 + 1)], "a.mp3");
  await expect(send(big)).rejects.toThrow("under");
});
