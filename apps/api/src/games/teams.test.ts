import { expect, test } from "vitest";
import {
  applyTeamEdit,
  createTeam,
  MAX_TEAMS,
  nextTeamName,
  parseTeamEdit,
  removeTeam,
  restoreTeamScores,
  type Team,
} from "./teams";

const teams = (): Team[] => [
  { id: "t1", name: "Team 1", participantIds: ["a", "b"], score: 100 },
  { id: "t2", name: "Team 2", participantIds: ["c", "d"], score: 200 },
];
const eligible = new Set(["a", "b", "c", "d", "e"]);
const id = "3f1c2b8e-9d4a-4c7e-8b1a-2e5f6a7b8c9d";

test("accepts a name, an emoji or an uploaded picture, and members", () => {
  expect(
    parseTeamEdit(
      { name: "  Reindeer ", image: "🦌", participantIds: ["a", "a", "e"] },
      "AB12CD",
      eligible,
    ),
  ).toEqual({
    name: "Reindeer",
    image: "🦌",
    participantIds: ["a", "e"],
  });
  expect(
    parseTeamEdit(
      { image: `/api/games/AB12CD/images/${id}` },
      "AB12CD",
      eligible,
    ).image,
  ).toBeDefined();
  expect(parseTeamEdit({ image: "" }, "AB12CD", eligible)).toEqual({
    image: "",
  });
});

test("refuses blank or long names, odd pictures and unknown players", () => {
  expect(() => parseTeamEdit({ name: " " }, "AB12CD", eligible)).toThrow();
  expect(() =>
    parseTeamEdit({ name: "x".repeat(33) }, "AB12CD", eligible),
  ).toThrow();
  expect(() =>
    parseTeamEdit({ image: "javascript:alert(1)" }, "AB12CD", eligible),
  ).toThrow();
  expect(() => parseTeamEdit({ image: "<img>" }, "AB12CD", eligible)).toThrow();
  expect(() => parseTeamEdit({ image: "hello" }, "AB12CD", eligible)).toThrow();
  expect(() =>
    parseTeamEdit({ participantIds: ["zz"] }, "AB12CD", eligible),
  ).toThrow();
});

test("moving a player in takes them out of their old team", () => {
  const { teams: next, moved } = applyTeamEdit(teams(), "t1", {
    participantIds: ["a", "c"],
  });
  expect(next[0]!.participantIds).toEqual(["a", "c"]);
  expect(next[1]!.participantIds).toEqual(["d"]);
  expect(moved).toEqual(
    new Map([
      ["b", undefined],
      ["c", "t1"],
    ]),
  );
});

test("renames and removes the picture without touching members or score", () => {
  const start = applyTeamEdit(teams(), "t2", { image: "🔔" }).teams;
  const { teams: next } = applyTeamEdit(start, "t2", {
    name: "Bells",
    image: "",
  });
  expect(next[1]).toEqual({
    id: "t2",
    name: "Bells",
    participantIds: ["c", "d"],
    score: 200,
  });
});

test("undo restores scores but keeps the new names and members", () => {
  const renamed = applyTeamEdit(teams(), "t1", {
    name: "Elves",
    participantIds: ["a"],
  }).teams;
  const scored = renamed.map((t) => ({ ...t, score: t.score + 100 }));
  const back = restoreTeamScores(scored, teams());
  expect(back[0]).toMatchObject({
    name: "Elves",
    participantIds: ["a"],
    score: 100,
  });
});

test("a new team gets the next free name and can take players from others", () => {
  const { teams: next, moved } = createTeam(teams(), "t3", {
    participantIds: ["b", "e"],
  });
  expect(next[2]).toEqual({
    id: "t3",
    name: "Team 3",
    participantIds: ["b", "e"],
    score: 0,
  });
  expect(next[0]!.participantIds).toEqual(["a"]);
  expect(moved).toEqual(
    new Map([
      ["b", "t3"],
      ["e", "t3"],
    ]),
  );
  expect(nextTeamName([{ ...teams()[0]!, name: "Team 2" }])).toBe("Team 3");
});

test("there is a limit on how many teams a room can have", () => {
  const many = Array.from({ length: MAX_TEAMS }, (_, i) => ({
    id: `t${i}`,
    name: `Team ${i + 1}`,
    participantIds: [],
    score: 0,
  }));
  expect(() => createTeam(many, "x", {})).toThrow();
});

test("deleting a team leaves its members without one", () => {
  const { teams: next, moved } = removeTeam(teams(), "t2");
  expect(next.map((t) => t.id)).toEqual(["t1"]);
  expect(moved).toEqual(
    new Map([
      ["c", undefined],
      ["d", undefined],
    ]),
  );
  expect(() => removeTeam(teams(), "nope")).toThrow("Team not found");
});
