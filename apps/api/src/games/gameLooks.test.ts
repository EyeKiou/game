import { expect, test } from "vitest";
import type { GameModuleMetadata } from "@gameon/types";
import { applyLook, MAX_TITLE, parseLook } from "./gameLooks";

const id = "3f1c2b8e-9d4a-4c7e-8b1a-2e5f6a7b8c9d";
const meta: GameModuleMetadata = {
  id: "fastest-finger",
  title: { en: "Fastest Finger", el: "Το Πιο Γρήγορο Δάχτυλο" },
  description: { en: "Everyone answers.", el: "Όλοι απαντούν." },
  type: "digital",
  languageCompatibility: "parallel_bilingual",
  defaultDurationSec: 30,
  supportsAudienceVoting: true,
  minPlayers: 1,
  maxPlayers: 100,
};

test("keeps what the host filled in and trims it", () => {
  expect(
    parseLook(
      {
        title: { en: " Quiz Blitz ", el: "" },
        cover: `/api/games/AB12CD/images/${id}`,
      },
      "AB12CD",
    ),
  ).toEqual({
    title: { en: "Quiz Blitz" },
    cover: `/api/games/AB12CD/images/${id}`,
  });
});

test("an all-blank look means back to the original", () => {
  expect(
    parseLook({ title: { en: "", el: " " }, cover: "" }, "AB12CD"),
  ).toBeUndefined();
});

test("refuses covers from other rooms, odd links and long names", () => {
  expect(() =>
    parseLook({ cover: `/api/games/ZZ99ZZ/images/${id}` }, "AB12CD"),
  ).toThrow();
  expect(() => parseLook({ cover: "javascript:alert(1)" }, "AB12CD")).toThrow();
  expect(() =>
    parseLook({ title: { en: "x".repeat(MAX_TITLE + 1) } }, "AB12CD"),
  ).toThrow();
  expect(
    parseLook({ cover: "https://example.com/cover.png" }, "AB12CD"),
  ).toEqual({
    cover: "https://example.com/cover.png",
  });
});

test("blank languages fall back to the game's own text", () => {
  const shown = applyLook(meta, meta, {
    title: { en: "Quiz Blitz" },
    cover: "https://x.y/c.png",
  });
  expect(shown.title).toEqual({
    en: "Quiz Blitz",
    el: "Το Πιο Γρήγορο Δάχτυλο",
  });
  expect(shown.description).toEqual(meta.description);
  expect(shown.cover).toBe("https://x.y/c.png");
});

test("removing the look restores the original, cover included", () => {
  const renamed = applyLook(meta, meta, {
    title: { en: "Quiz Blitz" },
    cover: "https://x.y/c.png",
  });
  const restored = applyLook(renamed, meta, undefined);
  expect(restored.title).toEqual(meta.title);
  expect(restored.cover).toBeUndefined();
});
