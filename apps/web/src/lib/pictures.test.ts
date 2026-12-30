import { readdirSync } from "node:fs";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { gameContent } from "../../../../packages/game-modules/src";
import {
  isPictureReady,
  loadAhead,
  loadPicture,
  partyArenaPictures,
} from "./pictures";

type Request = { src: string; ok: () => void; fail: () => void };
let requests: Request[] = [];

beforeEach(() => {
  requests = [];
  vi.stubGlobal(
    "Image",
    class {
      src = "";
      decode() {
        return new Promise<void>((ok, fail) =>
          requests.push({ src: this.src, ok, fail: () => fail(new Error()) }),
        );
      }
    },
  );
});
afterEach(() => vi.unstubAllGlobals());

test("the list to load ahead is exactly the Party Arena pictures", () => {
  const files = readdirSync("public/games/who-is-it").filter((f) =>
    f.endsWith(".webp"),
  );
  expect(partyArenaPictures).toEqual(
    files.sort().map((f) => `/games/who-is-it/${f}`),
  );
  expect([...partyArenaPictures].sort()).toEqual(
    gameContent["who-is-it"]!.map((item) => item.image).sort(),
  );
});

test("a picture is ready only once decoded, and is requested once", async () => {
  const first = loadPicture("/a");
  const second = loadPicture("/a");
  expect(requests).toHaveLength(1);
  expect(isPictureReady("/a")).toBe(false);
  requests[0]!.ok();
  await Promise.all([first, second]);
  expect(isPictureReady("/a")).toBe(true);
});

test("a broken picture does not hold up the question, and is tried again", async () => {
  const first = loadPicture("/broken");
  requests[0]!.fail();
  await first;
  expect(isPictureReady("/broken")).toBe(false);
  void loadPicture("/broken");
  expect(requests).toHaveLength(2);
});

test("loading ahead keeps to a few requests at a time", async () => {
  const all = loadAhead(["/1", "/2", "/3", "/4"], 2);
  expect(requests.map((r) => r.src)).toEqual(["/1", "/2"]);
  requests[0]!.ok();
  await vi.waitFor(() => expect(requests).toHaveLength(3));
  requests[1]!.ok();
  requests[2]!.fail();
  await vi.waitFor(() => expect(requests).toHaveLength(4));
  requests[3]!.ok();
  await all;
});
