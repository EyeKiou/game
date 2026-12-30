import { expect, test } from "vitest";
import { gameContent, gameModules } from "../../../../packages/game-modules/src";
import { EventsService } from "../events/events.service";
import { RoomScope, type RoomsService } from "../storage/rooms.service";
import type { StorageService } from "../storage/storage.service";
import { GamesService } from "./games.service";

const ids = ["balloon-burst", "balloon-battle", "cup-balance-battle", "toilet-paper-race", "ping-pong-football", "plate-wind", "waist-pendulum", "shake-the-box", "candy-cane-fishing", "elephant-bowling", "bottle-flip"];

/** The real engine working on one room in memory, with nothing saved. */
async function show(gameId: string, players: number, mode: "MULTI" | "DUEL" | "TEAMS" | "SINGLE" = "MULTI") {
  let timers!: Parameters<RoomsService["useTimers"]>[0];
  const rooms = { scope: () => scope, useTimers: (t: typeof timers) => (timers = t) } as unknown as RoomsService;
  const storage = { createRoom: async () => true } as unknown as StorageService;
  const events = new EventsService(storage, rooms);
  const games = new GamesService(events, rooms, storage);
  const { roomCode: code, hostToken: token, id } = await events.create("Party", "host");
  const scope: RoomScope = new RoomScope(
    { id, title: "Party", roomCode: code, hostToken: token, state: "LOBBY", qrVisible: true, participants: new Map() },
    {},
    0,
  );
  const people = Array.from({ length: players }, (_, i) => {
    const { id } = events.join(code, { firstName: `P${i}` }).participant;
    events.updateCompetitionParticipant(code, id, { category: "EMPLOYEE", status: "APPROVED" } as never);
    return id;
  });
  games.enqueue(code, token, gameId);
  games.control(code, token, "start");
  games.select(code, token, { mode, count: players });
  games.select(code, token, { action: "confirm" });
  const act = (action: string, payload?: object) => games.hostAction(code, token, action, payload);
  const state = () => games.hostState(code, token);
  const points = (id: string) => state().participantPrivateState.find((p) => p.id === id)!.employeeScore;
  /** Runs the engine clock as if the pending three-second pause were over. */
  const settle = () => {
    if (scope.game.advance) timers.run(code);
  };
  const timeUp = () => {
    expect(timers.dueAt(scope)).toBeGreaterThan(Date.now());
    timers.run(code);
  };
  const gone = (id: string) => {
    scope.event.participants.get(id)!.connected = false;
  };
  const eliminate = (id: string) => events.updateCompetitionParticipant(code, id, { competitionStatus: "ELIMINATED" });
  return { eliminate, gone, games, code, token, people, act, state, points, settle, timeUp };
}

test("the catalog has each party game once, with limits, equipment and both languages", () => {
  const limits = { "balloon-burst": [2, 4], "balloon-battle": [3, 10], "cup-balance-battle": [2, 10], "toilet-paper-race": [2, 6], "ping-pong-football": [2, 4], "plate-wind": [2, 4], "waist-pendulum": [2, 4], "shake-the-box": [2, 4], "candy-cane-fishing": [2, 4], "elephant-bowling": [2, 4], "bottle-flip": [2, 6] };
  for (const id of ids) {
    const found = gameModules.filter((m) => m.id === id);
    expect(found).toHaveLength(1);
    expect([found[0]!.minPlayers, found[0]!.maxPlayers]).toEqual(limits[id as keyof typeof limits]);
    expect(found[0]!.equipment!.en).toHaveLength(found[0]!.equipment!.el.length);
    expect(gameContent[id]!.every((item) => item.prompt.en && item.prompt.el)).toBe(true);
  }
});

test.each(["balloon-burst", "toilet-paper-race", "plate-wind"])("%s: the first to finish wins 100 and the round closes", async (id) => {
  const s = await show(id, 3);
  s.act("goal", { sideId: s.people[1] });
  expect(() => s.act("goal", { sideId: s.people[0] })).toThrow("not in play");
  expect(s.state().moduleState.winnerIds).toEqual([s.people[1]]);
  expect(s.state().cue).toMatch(/^winner/);
  expect(s.points(s.people[1]!)).toBe(100);
  s.settle();
  expect(s.state().state).toBe("LEADERBOARD");
});

test("Balloon Battle: the last balloon wins, and being out does not remove anyone from the show", async () => {
  const s = await show("balloon-battle", 3);
  const [a, b, c] = s.people as [string, string, string];
  s.act("knock-out", { participantId: a });
  expect(s.state().moduleState).toMatchObject({ outIds: [a], winnerIds: [] });
  expect(() => s.act("knock-out", { participantId: a })).toThrow("not in play");
  s.act("back-in", { participantId: a });
  expect(s.state().moduleState.outIds).toEqual([]);
  s.act("knock-out", { participantId: a });
  s.act("knock-out", { participantId: b });
  expect(s.state().moduleState.winnerIds).toEqual([c]);
  expect([a, b, c].map(s.points)).toEqual([0, 0, 100]);
  expect(() => s.act("knock-out", { participantId: c })).toThrow("not in play");
  expect(s.state().participantPrivateState.every((p) => p.competitionStatus === "ACTIVE")).toBe(true);
  s.games.score(s.code, s.token, { action: "undo", delta: 0 });
  expect(s.points(c)).toBe(0);
});

test("Balloon Battle needs three players", async () => {
  await expect(show("balloon-battle", 2)).rejects.toThrow("more eligible contestants");
});

test("Cup Balance: instructions keep changing, eliminations stay, and a winner ends it", async () => {
  const s = await show("cup-balance-battle", 3);
  const [a, b] = s.people as [string, string];
  s.act("knock-out", { participantId: a });
  for (let i = 0; i < 40; i++) {
    const before = s.state().moduleState.prompt;
    if (i % 2) s.act("next-prompt");
    else {
      s.timeUp();
      s.settle();
    }
    expect(s.state().state).toBe("ROUND_ACTIVE");
    expect(s.state().moduleState.prompt).not.toBe(before);
    expect(s.state().moduleState.outIds).toEqual([a]);
  }
  s.act("knock-out", { participantId: b });
  s.settle();
  expect(s.state().state).toBe("LEADERBOARD");
});

test("Cup Balance can draw every instruction", () => {
  const m = gameModules.find((g) => g.id === "cup-balance-battle")!;
  const context = { roomCode: "T", now: 0, players: [], config: {} };
  const start = m.onStart(m.createInitialState(), { ...context, random: 0 });
  const drawn = Array.from({ length: 9 }, (_, i) =>
    m.onHostAction(start, { type: "next-prompt" }, { ...context, random: i / 9 + 0.01 }).index);
  expect(drawn).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test("Ping-Pong: three goals win a duel, and a goal can be taken back", async () => {
  const s = await show("ping-pong-football", 2, "DUEL");
  const [a, b] = s.people as [string, string];
  const goals = (id: string) => s.state().moduleState.goals!.find((g) => g.id === id)!.count;
  s.act("goal", { sideId: a });
  expect(s.state().cue).toMatch(/^goal/);
  s.act("goal", { sideId: a, delta: -1 });
  expect(goals(a)).toBe(0);
  expect(() => s.act("goal", { sideId: a, delta: -1 })).toThrow("not in play");
  s.act("goal", { sideId: b });
  s.act("goal", { sideId: b });
  expect(s.state().moduleState.winnerIds).toEqual([]);
  s.act("goal", { sideId: b });
  expect(s.state().moduleState.winnerIds).toEqual([b]);
  expect([s.points(a), s.points(b)]).toEqual([0, 100]);
  expect(() => s.act("goal", { sideId: a })).toThrow("not in play");
});

test("Ping-Pong: a winning team and all its players score", async () => {
  const s = await show("ping-pong-football", 4, "TEAMS");
  const [team, other] = s.state().teams;
  expect(s.state().moduleState.goals!.map((g) => g.id)).toEqual([team!.id, other!.id]);
  for (let i = 0; i < 3; i++) s.act("goal", { sideId: team!.id });
  expect(team!.participantIds.map(s.points)).toEqual([100, 100]);
  expect(other!.participantIds.map(s.points)).toEqual([0, 0]);
  s.settle();
  expect(s.state().leaderboardVisible).toBe(false);
  s.games.control(s.code, s.token, "toggle-leaderboard");
  expect(s.state().teams.map((t) => t.score)).toEqual([100, 0]);
});

test.each([
  ["waist-pendulum", 10, 60, "point"],
  ["shake-the-box", 8, 60, "point"],
  ["candy-cane-fishing", 5, 60, "point"],
  ["elephant-bowling", 10, 60, "point"],
  ["bottle-flip", 3, 90, "flip"],
])("%s: the first to reach %i wins, and the result is kept", async (id, target, seconds, cue) => {
  const s = await show(id, 4);
  const [a, b] = s.people as [string, string];
  const count = (side: string) => s.state().moduleState.goals!.find((g) => g.id === side)!.count;
  expect(s.state().moduleState.goalTarget).toBe(target);
  expect(s.state().currentGame!.defaultDurationSec).toBe(seconds);
  s.act("goal", { sideId: b, delta: target - 1 });
  expect(s.state().cue).toMatch(new RegExp(`^${cue}:`));
  s.act("goal", { sideId: b, delta: -1 });
  expect(count(b)).toBe(target - 2);
  expect(s.state().moduleState.winnerIds).toEqual([]);
  s.act("goal", { sideId: a, delta: 99 });
  expect(count(a)).toBe(target);
  expect(s.state().moduleState.winnerIds).toEqual([a]);
  expect([a, b].map(s.points)).toEqual([100, 0]);
  expect(s.state().results).toMatchObject([{ gameId: id, winners: ["P0"], losers: ["P1", "P2", "P3"] }]);
  s.settle();
  expect(s.state().state).toBe("LEADERBOARD");
});

test("the TV hides the scores until the host shows them, and always has them for the podium", async () => {
  const s = await show("balloon-burst", 2);
  const tv = () => s.games.publicStateFor(s.code);
  s.act("goal", { sideId: s.people[1] });
  s.settle();
  expect(tv()).toMatchObject({ state: "LEADERBOARD", leaderboardVisible: false, leaderboard: [] });
  expect(s.state().leaderboard[0]).toMatchObject({ id: s.people[1], score: 100 });
  s.games.control(s.code, s.token, "toggle-leaderboard");
  expect(tv().leaderboard[0]).toMatchObject({ id: s.people[1], score: 100 });
  s.games.control(s.code, s.token, "toggle-leaderboard");
  s.games.control(s.code, s.token, "next-step");
  expect(tv().state).toBe("FINAL_PODIUM");
  expect(tv().leaderboard[0]).toMatchObject({ id: s.people[1], score: 100 });
});

test.each([
  ["balloon-burst", "MULTI"], ["toilet-paper-race", "MULTI"], ["plate-wind", "MULTI"], ["ping-pong-football", "DUEL"], ["waist-pendulum", "MULTI"],
  ["shake-the-box", "MULTI"], ["candy-cane-fishing", "MULTI"], ["elephant-bowling", "MULTI"], ["bottle-flip", "MULTI"], ["balloon-battle", "MULTI"],
] as const)("%s: after the buzzer the game waits, and the host names the winner", async (id, mode) => {
  const s = await show(id, mode === "DUEL" ? 2 : 3, mode);
  const [a, b] = s.people as [string, string];
  expect(() => s.act("name-winner", { sideId: a })).toThrow("not in play");
  s.timeUp();
  s.settle();
  expect(s.state()).toMatchObject({ state: "ROUND_ACTIVE", timer: { endsAt: null }, results: [] });
  s.act("name-winner", { sideId: a });
  expect(() => s.act("name-winner", { sideId: b })).toThrow("not in play");
  expect(s.state().cue).toMatch(/^winner:/);
  expect([a, b].map(s.points)).toEqual([100, 0]);
  expect(s.state().results).toHaveLength(1);
  s.settle();
  expect(s.state().state).toBe("LEADERBOARD");
});

test("after the buzzer the host can still count a late cup, or end without a winner", async () => {
  const s = await show("elephant-bowling", 2);
  s.act("goal", { sideId: s.people[0], delta: 9 });
  s.timeUp();
  s.act("goal", { sideId: s.people[0] });
  expect(s.points(s.people[0]!)).toBe(100);

  const none = await show("elephant-bowling", 2);
  none.timeUp();
  none.games.control(none.code, none.token, "next-step");
  expect(none.state()).toMatchObject({ state: "ROUND_REVIEW", results: [] });
});

test("Balloon Battle after the buzzer: someone who is out cannot win, and playing on still works", async () => {
  const s = await show("balloon-battle", 3);
  const [a, b, c] = s.people as [string, string, string];
  s.act("knock-out", { participantId: a });
  s.timeUp();
  expect(() => s.act("name-winner", { sideId: a })).toThrow("not in play");
  s.act("knock-out", { participantId: b });
  expect(s.state().moduleState.winnerIds).toEqual([c]);
});

test("Ping-Pong never makes more than two teams", async () => {
  const s = await show("bottle-flip", 4);
  s.games.enqueue(s.code, s.token, "ping-pong-football");
  s.games.control(s.code, s.token, "skip");
  s.games.select(s.code, s.token, { mode: "TEAMS", teams: 4 });
  expect(s.state().teams.map((t) => t.participantIds.length)).toEqual([2, 2]);
});

const rightAnswer = (s: Awaited<ReturnType<typeof show>>) => {
  const { items, index } = s.state().privateState.module as { items: (typeof gameContent)[string]; index: number };
  return { answer: items[index]!.answer!.en };
};

test("Grand Final: every finalist answers, the audience cannot close a stage, and the last stage counts double", async () => {
  const s = await show("grand-final", 4, "DUEL");
  const finalists = s.state().selectedPlayers.map((p) => p.id);
  const [a, b] = finalists as [string, string];
  const guest = s.people.find((id) => !finalists.includes(id))!;
  const stages = gameContent["grand-final"]!.length;
  for (let i = 0; i < stages; i++) {
    const before = s.points(b);
    s.games.playerInput(s.code, guest, rightAnswer(s));
    s.games.playerInput(s.code, a, { answer: "wrong" });
    expect(s.state().timer.endsAt).not.toBeNull();
    s.games.playerInput(s.code, b, rightAnswer(s));
    expect(s.points(b) - before).toBe(i === stages - 1 ? 200 : 100);
    expect(s.state().cue).toMatch(/^correct:/);
    s.settle();
  }
  expect(s.state().state).toBe("LEADERBOARD");
  expect(s.points(a)).toBe(0);
});

test("Picture Duel: a right answer from the audience does not end the duel", async () => {
  const s = await show("picture-duel", 3, "DUEL");
  const duel = s.state().selectedPlayers.map((p) => p.id);
  s.games.playerInput(s.code, s.people.find((id) => !duel.includes(id))!, rightAnswer(s));
  s.games.playerInput(s.code, duel[0]!, rightAnswer(s));
  expect(s.points(duel[0]!)).toBe(100);
  expect(() => s.games.playerInput(s.code, duel[1]!, rightAnswer(s))).toThrow("closed");
});

test("Comeback: only eliminated players answer, and each question brings one of them back", async () => {
  const s = await show("bottle-flip", 4);
  const [a, b, active] = s.people as [string, string, string];
  for (const id of [a, b]) s.eliminate(id);
  s.games.enqueue(s.code, s.token, "comeback-challenge");
  s.games.control(s.code, s.token, "skip");
  s.games.select(s.code, s.token, { mode: "ALL_EMPLOYEES" });
  s.games.select(s.code, s.token, { action: "confirm" });
  const status = (id: string) => s.state().participantPrivateState.find((p) => p.id === id)!.competitionStatus;
  expect(() => s.games.playerInput(s.code, active, rightAnswer(s))).toThrow("Only eliminated players");
  s.games.playerInput(s.code, a, rightAnswer(s));
  expect([a, b].map(status)).toEqual(["ACTIVE", "ELIMINATED"]);
  s.settle();
  expect(s.state().state).toBe("ROUND_ACTIVE");
  expect(() => s.games.playerInput(s.code, a, rightAnswer(s))).toThrow("Only eliminated players");
  s.games.playerInput(s.code, b, rightAnswer(s));
  expect(status(b)).toBe("ACTIVE");
  s.settle();
  expect(s.state().state).toBe("LEADERBOARD");
});

test("undoing a win takes back its points and its result", async () => {
  const s = await show("plate-wind", 2);
  s.act("goal", { sideId: s.people[0] });
  expect(s.state().results).toHaveLength(1);
  s.games.score(s.code, s.token, { action: "undo", delta: 0 });
  expect(s.state().results).toEqual([]);
  expect(s.points(s.people[0]!)).toBe(0);
});

test("a counting game can be played in teams, and nonsense steps are refused", async () => {
  const s = await show("waist-pendulum", 4, "TEAMS");
  const [team] = s.state().teams;
  expect(() => s.act("goal", { sideId: team!.id, delta: "x" })).toThrow("not in play");
  s.act("goal", { sideId: team!.id, delta: 10 });
  expect(s.state().results[0]!.winners).toHaveLength(2);
  expect(s.state().results[0]!.losers).toHaveLength(2);
});

test("party actions do nothing in the other games", async () => {
  const s = await show("describe-the-word", 2);
  expect(() => s.act("knock-out", { participantId: s.people[0] })).toThrow("not in play");
  expect(s.state().moduleState).not.toHaveProperty("winnerIds");
});

test("Find It First: one tap names the winner, and every challenge starts clean", async () => {
  const s = await show("find-it-first", 4);
  const [a, b] = s.people as [string, string];
  const challenges = gameContent["find-it-first"]!.length;
  expect(challenges).toBe(10);
  s.act("goal", { sideId: a });
  expect(s.state().cue).toMatch(/^winner:/);
  expect(s.state().moduleState.winnerIds).toEqual([a]);
  expect(() => s.act("goal", { sideId: b })).toThrow("not in play");
  s.settle();
  expect(s.state().moduleState).toMatchObject({ promptIndex: 1, winnerIds: [] });

  // Nobody finds the second one.
  s.timeUp();
  s.settle();
  expect(s.state().moduleState.promptIndex).toBe(2);
  for (let i = 2; i < challenges; i++) {
    expect(s.state().state).toBe("ROUND_ACTIVE");
    s.act("goal", { sideId: b });
    s.settle();
  }
  expect(s.state().state).toBe("LEADERBOARD");
  expect([a, b].map(s.points)).toEqual([100, 800]);
  expect(s.state().results).toHaveLength(9);
  expect(s.state().results[0]).toMatchObject({ winners: ["P0"], losers: ["P1", "P2", "P3"] });
});

test("Find It First picks several players unless the host chooses otherwise", async () => {
  const s = await show("find-it-first", 6);
  expect(s.state().selectedPlayers).toHaveLength(6);
  s.games.enqueue(s.code, s.token, "find-it-first");
  expect(s.state().selectionMode).toBe("MULTI");
});

test("Cup Tower: the game waits after the buzzer until the host picks the tallest tower", async () => {
  const s = await show("cup-tower", 3);
  const [a, b] = s.people as [string, string];
  // Someone finishes the first challenge in time.
  s.act("goal", { sideId: a });
  s.settle();
  expect(s.state().moduleState).toMatchObject({ promptIndex: 1, winnerIds: [] });

  s.timeUp();
  expect(s.state().cue).toMatch(/^buzzer:/);
  s.settle();
  expect(s.state()).toMatchObject({ state: "ROUND_ACTIVE", timer: { endsAt: null }, moduleState: { promptIndex: 1 } });
  s.act("goal", { sideId: b });
  expect(s.state().cue).toMatch(/^winner:/);
  s.settle();
  expect(s.state().state).toBe("LEADERBOARD");
  expect([a, b].map(s.points)).toEqual([100, 100]);
  expect(s.state().results.map((r) => r.winners)).toEqual([["P0"], ["P1"]]);
});

test("Cup Tower: with no winner the host moves on", async () => {
  const s = await show("cup-tower", 2);
  s.timeUp();
  s.act("next-prompt");
  expect(s.state().moduleState.promptIndex).toBe(1);
  expect(s.state().timer.endsAt).not.toBeNull();
  s.timeUp();
  s.games.control(s.code, s.token, "next-step");
  expect(s.state().state).toBe("ROUND_REVIEW");
  expect(s.state().results).toEqual([]);
});

test("Describe the Word: teams take turns, everyone in the team scores, and taps count once", async () => {
  const s = await show("describe-the-word", 4, "TEAMS");
  const phone = (id: string) => s.games.playerState(s.code, id)!.moduleState;
  const givers = () => s.people.filter((id) => phone(id).secretWord);
  const turn = () => s.state().moduleState.turn!;
  const word = () => {
    const { items, index } = s.state().privateState.module as { items: Array<{ word: { en: string; el: string } }>; index: number };
    return { index, ...items[index]!.word };
  };
  const seen: string[] = [];
  for (let n = 0; n < 4; n++) {
    const team = s.state().teams[n % 2]!;
    expect(turn()).toMatchObject({ number: n + 1, total: 4, sideId: team.id, ended: false });
    expect(givers()).toEqual([turn().giverId]);
    expect(team.participantIds).toContain(turn().giverId);
    seen.push(turn().giverId);

    // Only the describer and the host may know the word.
    const { index, en, el } = word();
    const others = [s.games.publicStateFor(s.code), ...s.people.filter((id) => id !== turn().giverId).map((id) => s.games.playerState(s.code, id))];
    for (const text of [en, el]) expect(JSON.stringify(others)).not.toContain(text);

    const before = s.points(team.participantIds[0]!);
    s.act("correct-word", { index });
    s.act("correct-word", { index });
    s.act("skip-word", { index: word().index });
    expect(team.participantIds.map(s.points)).toEqual([before + 20, before + 20]);
    expect(word().index).toBe((index + 2) % 40);

    s.timeUp();
    expect(givers()).toEqual([]);
    s.act("correct-word");
    expect(s.points(team.participantIds[0]!)).toBe(before + 20);
    if (n === 3) break;
    s.settle();
    expect(s.state().state).toBe("ROUND_ACTIVE");
    const announced = turn().next!.giverName;
    s.act("next-turn", { turn: n });
    s.act("next-turn", { turn: n });
    expect(turn().giverName).toBe(announced);
    expect(s.state().timer.endsAt).not.toBeNull();
  }
  // Everybody described once.
  expect(new Set(seen).size).toBe(4);
  s.settle();
  expect(s.state().state).toBe("LEADERBOARD");
  expect(s.state().teams.map((t) => t.score)).toEqual([40, 40]);
  expect(() => s.act("correct-word")).toThrow("round is over");
  s.games.score(s.code, s.token, { action: "undo", delta: 0 });
  expect(s.state().teams.map((t) => t.score)).toEqual([40, 20]);
});

test("Describe the Word: nobody types, and a describer who left is passed over", async () => {
  const s = await show("describe-the-word", 3);
  expect(s.state().moduleState.turn).toMatchObject({ total: 2, sides: [{ words: 0 }] });
  const [a, b, c] = s.people as [string, string, string];
  expect(() => s.games.playerInput(s.code, b, { answer: "Snowman" })).toThrow("out loud");
  const first = s.state().moduleState.turn!.giverId;
  s.timeUp();
  const next = s.people.find((id) => s.state().participantPrivateState.find((p) => p.id === id)!.firstName === s.state().moduleState.turn!.next!.giverName)!;
  s.gone(next);
  s.act("next-turn");
  expect([a, b, c].filter((id) => id !== first && id !== next)).toEqual([s.state().moduleState.turn!.giverId]);
});

test("Describe the Word needs two players in every team", async () => {
  await expect(show("describe-the-word", 3, "TEAMS")).rejects.toThrow("at least two players");
});

test("Describe the Word has 40 words, each with three forbidden words that never include it", () => {
  const items = gameContent["describe-the-word"]!;
  expect(items).toHaveLength(40);
  for (const lang of ["en", "el"] as const) {
    expect(new Set(items.map((i) => i.word![lang])).size).toBe(40);
    for (const { word, taboo } of items) {
      expect(new Set(taboo![lang]).size, word![lang]).toBe(3);
      expect(taboo![lang].join(" ").toLowerCase().split(" ")).not.toContain(word![lang].toLowerCase());
    }
  }
});

type Shown = Awaited<ReturnType<typeof show>>;
const gifts = (s: Shown) => s.state().privateState.module as { gifts: { order: number[] }; items: (typeof gameContent)[string]; claimedBoxIds: string[] };
/** The closed box that holds a gift of this kind. */
const boxWith = (s: Shown, kind: "again" | "value" | "plain") => {
  const { items, gifts: { order }, claimedBoxIds } = gifts(s);
  return order.map((item, i) => ({ id: String(i + 1), item: items[item]! })).find(({ id, item }) =>
    !claimedBoxIds.includes(id) && (kind === "plain" ? !item.again && !item.value : !!item[kind]))!.id;
};
const picker = (s: Shown) => s.state().moduleState.gift!.pickerId!;
const pick = (s: Shown, boxId: string, id = picker(s)) => s.games.playerInput(s.code, id, { boxId });

test("Mystery Gifts: one pick each, no clock, and bonus points and second chances work", async () => {
  const s = await show("mystery-gifts", 3, "SINGLE");
  const first = picker(s);
  expect(s.state().timer.endsAt).toBeNull();
  expect(() => pick(s, "1", s.people.find((id) => id !== first))).toThrow("Only the selected player");
  expect(() => pick(s, "9")).toThrow("one of the boxes");

  // The second chance keeps the turn, and the same phone may pick again.
  const again = boxWith(s, "again");
  pick(s, again);
  expect(() => pick(s, boxWith(s, "value"))).toThrow("already picked");
  expect(() => s.act("next-player")).toThrow("Open the chosen box first");
  expect(s.state().moduleState.reveal).toBeUndefined();
  s.act("reveal-box", { boxId: again });
  expect(s.state().moduleState.gift).toMatchObject({ again: true, done: false });
  expect(s.state().results).toEqual([]);

  const bonus = boxWith(s, "value");
  pick(s, bonus);
  expect(s.state().moduleState.reveal).toBeUndefined();
  s.act("reveal-box", { boxId: bonus });
  s.act("reveal-box", { boxId: bonus });
  expect(s.points(first)).toBe(100);
  expect(s.state().moduleState).toMatchObject({ reveal: "Bonus 100 points", revealEl: "Μπόνους 100 βαθμοί", gift: { done: true } });
  expect(s.games.playerState(s.code, first)!.moduleState.reveal).toBeTruthy();
  expect(s.state().results).toMatchObject([{ winners: [expect.any(String)], losers: [], prize: { en: "Bonus 100 points" } }]);
  expect(() => pick(s, boxWith(s, "plain"))).toThrow("already picked");
  s.act("reveal-box", { boxId: boxWith(s, "plain") });
  expect(gifts(s).claimedBoxIds).toHaveLength(2);

  // Undo takes back the points and the record.
  s.games.score(s.code, s.token, { action: "undo", delta: 0 });
  expect(s.points(first)).toBe(0);
  expect(s.state().results).toEqual([]);
});

test("Mystery Gifts: the next player is somebody new, opened boxes stay open, and the last box ends the game", async () => {
  const s = await show("mystery-gifts", 6, "SINGLE");
  const seen: string[] = [];
  while (gifts(s).claimedBoxIds.length < 6) {
    if (s.state().moduleState.gift!.done) {
      const step = s.state().moduleState.gift!.step;
      s.act("next-player", { step });
      s.act("next-player", { step });
      expect(s.state().moduleState.reveal).toBeUndefined();
    }
    if (seen.at(-1) !== picker(s)) seen.push(picker(s));
    expect(s.state().selectedPlayers.map((p) => p.id)).toEqual([picker(s)]);
    const box = s.state().moduleState.boxes!.find((b) => !b.claimed)!.id;
    pick(s, box);
    s.act("reveal-box", { boxId: box });
  }
  expect(new Set(seen).size).toBe(seen.length);
  s.settle();
  expect(s.state().state).toBe("LEADERBOARD");
  expect(s.state().results).toHaveLength(5);
});

test("Mystery Gifts: the host's own picks go in order, and the host can call a specific player", async () => {
  const s = await show("mystery-gifts", 3);
  const chosen = s.people.find((id) => id !== picker(s))!;
  s.act("next-player", { participantId: chosen });
  expect(picker(s)).toBe(chosen);
  const left = s.people.filter((id) => id !== chosen);
  s.gone(left[0]!);
  s.act("next-player");
  expect(picker(s)).toBe(left[1]);
  s.act("next-player", { participantId: left[0] });
  expect(picker(s)).not.toBe(left[0]);
});

test("Mystery Gifts are mixed, and only the host knows what is in a closed box", async () => {
  const orders = new Set<string>();
  for (let i = 0; i < 12; i++) {
    const s = await show("mystery-gifts", 2, "SINGLE");
    expect([...gifts(s).gifts.order].sort()).toEqual([0, 1, 2, 3, 4, 5]);
    orders.add(gifts(s).gifts.order.join());
    pick(s, "1");
    const open = JSON.stringify([s.games.publicStateFor(s.code), ...s.people.map((id) => s.games.playerState(s.code, id))]);
    for (const { reward } of gifts(s).items) for (const text of [reward!.en, reward!.el]) expect(open).not.toContain(text);
    expect(open).not.toContain('"order"');
  }
  expect(orders.size).toBeGreaterThan(5);
});

test("Play again: the same game with players who have not been up yet, and scores are kept", async () => {
  const s = await show("elephant-bowling", 6);
  // Six players, but only four fit.
  const first = s.state().selectedPlayers.map((p) => p.id);
  expect(first).toHaveLength(4);
  const again = () => s.games.control(s.code, s.token, "play-again");
  expect(again).toThrow("Finish the round");
  s.act("goal", { sideId: first[0], delta: 10 });
  s.settle();
  s.games.control(s.code, s.token, "toggle-leaderboard");
  again();
  expect(s.state()).toMatchObject({ state: "CONTESTANT_SELECTION", leaderboardVisible: false, spotlight: { active: true }, currentGame: { id: "elephant-bowling" } });
  const second = s.state().selectedPlayers.map((p) => p.id);
  expect(second).toHaveLength(4);
  for (const id of s.people.filter((p) => !first.includes(p))) expect(second).toContain(id);
  s.games.select(s.code, s.token, { action: "confirm" });
  expect(s.state()).toMatchObject({ state: "ROUND_ACTIVE", moduleState: { winnerIds: [] } });
  expect(s.state().moduleState.goals!.every((g) => g.count === 0)).toBe(true);
  expect(s.points(first[0]!)).toBe(100);
  expect(s.state().results).toHaveLength(1);
  expect(s.state().queue).toHaveLength(1);
});

test("Play again keeps the teams format, and lets the host choose when too few players are left", async () => {
  const s = await show("ping-pong-football", 4, "TEAMS");
  const finish = () => {
    s.act("goal", { sideId: s.state().teams[0]!.id, delta: 3 });
    s.settle();
  };
  finish();
  s.games.control(s.code, s.token, "play-again");
  expect(s.state().teams).toHaveLength(2);
  s.games.select(s.code, s.token, { action: "confirm" });
  finish();
  s.people.slice(1).forEach(s.gone);
  s.games.control(s.code, s.token, "play-again");
  expect(s.state()).toMatchObject({ state: "GAME_INTRO", selectedPlayers: [] });
});
