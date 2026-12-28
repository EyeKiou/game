import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { gameContent } from "../../../../packages/game-modules/src";

const items = gameContent["who-is-it"]!;
const publicDir = path.resolve(__dirname, "../../../web/public");

describe("Who Is It questions", () => {
  it("has one question per colleague", () => {
    expect(items).toHaveLength(23);
    expect(new Set(items.map((i) => i.answer!.en)).size).toBe(23);
    expect(new Set(items.map((i) => i.image)).size).toBe(23);
  });

  it.each(items.map((item) => [item.answer!.en, item] as const))(
    "%s: four different names with the right one at the same place in both languages",
    (name, item) => {
      const { en, el } = item.options!;
      expect(new Set(en).size).toBe(4);
      expect(new Set(el).size).toBe(4);
      expect(en).toContain(name);
      expect(el.indexOf(item.answer!.el)).toBe(en.indexOf(name));
    },
  );

  it("points at pictures that exist and do not give the name away", () => {
    for (const item of items) {
      expect(existsSync(path.join(publicDir, item.image!))).toBe(true);
      expect(item.image).toMatch(/^\/games\/who-is-it\/[0-9a-f]{10}\.webp$/);
    }
  });
});
