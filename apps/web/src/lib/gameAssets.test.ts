import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { gameModules } from "../../../../packages/game-modules/src";
import { gameGuide } from "./gameGuide";
import { gameRules } from "./gameRules";
import { roundMusic, roundTrack } from "./roundMusic";

test("every game has its own track, and the file is there", () => {
  const ids = gameModules.map((m) => m.id);
  expect(Object.keys(roundMusic).sort()).toEqual([...ids].sort());
  expect(new Set(Object.values(roundMusic)).size).toBe(ids.length);
  for (const id of ids)
    expect(existsSync(`public${roundTrack(id)}`), id).toBe(true);
});

test("an unknown game falls back to the shared round music", () => {
  expect(roundTrack("new-game")).toBe("/sounds/round-timer.m4a");
  expect(roundTrack()).toBe("/sounds/round-timer.m4a");
});

test("every game has a cover, a guide and rules in both languages", () => {
  for (const { id } of gameModules) {
    expect(existsSync(`public/games/${id}.svg`), id).toBe(true);
    expect(gameGuide[id]?.prepare.length, id).toBeGreaterThan(0);
    expect(gameGuide[id]?.rules.length, id).toBeGreaterThan(0);
    expect(gameRules[id]?.en.length, id).toBe(gameRules[id]?.el.length);
  }
});
