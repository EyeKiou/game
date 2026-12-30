import { PrismaClient } from "@prisma/client";
import { afterAll, afterEach, beforeEach, expect, test, vi } from "vitest";
import type { SampleItem } from "../../../../packages/game-modules/src";
import { AccountsService } from "../accounts/accounts.service";
import { EventsService } from "../events/events.service";
import { GamesService } from "../games/games.service";
import { LoginLimitStorage } from "./login-limit.storage";
import { RoomsService } from "./rooms.service";
import { StorageService } from "./storage.service";

const login = { email: "host@example.com", password: "correct horse" };
const photo = "data:image/png;base64,AAAA";
const db = new PrismaClient();
const servers: StorageService[] = [];

/** One more server on the same database, knowing nothing yet. */
function boot() {
  const storage = new StorageService();
  servers.push(storage);
  const rooms = new RoomsService(storage);
  const events = new EventsService(storage, rooms);
  const games = new GamesService(events, rooms, storage);
  return { accounts: new AccountsService(storage), storage, rooms, events, games };
}
type App = ReturnType<typeof boot>;
async function party({ accounts, events }: App) {
  const { token } = await accounts.signup(login);
  const host = await accounts.authenticate(token);
  return { token, ...(await events.create("Party", host.id)) };
}
const join = (app: App, code: string, firstName: string, photoData?: string) =>
  app.rooms.write(code, () => app.events.join(code, { firstName, photoData }));
const lobby = (app: App, code: string, known?: number) =>
  app.rooms.read(code, () => app.events.snapshot(code), known);
const version = async () => (await db.room.findFirstOrThrow()).version;

/** A game with everyone approved, up to the point where answers count. */
async function round(app: App, players: number, gameId = "fastest-finger") {
  const { roomCode: code, hostToken: token } = await party(app);
  const people = await app.rooms.write(code, () =>
    Array.from({ length: players }, (_, i) => {
      const joined = app.events.join(code, { firstName: `P${i}` });
      app.events.moderate(code, token, joined.participant.id, "approve");
      return joined.participant.id;
    }),
  );
  await app.rooms.write(code, () => {
    app.games.enqueue(code, token, gameId);
    app.games.control(code, token, "start");
    app.games.select(code, token, {});
    app.games.select(code, token, { action: "confirm" });
  });
  return { code, token, people };
}
/** Moves the end of the round, or of the pause after it, into the past. */
async function runOut(code: string) {
  const row = await db.room.findUniqueOrThrow({ where: { code } });
  const game = JSON.parse(row.game!);
  if (game.advance) game.advance.at = 0;
  else game.timer.endsAt = new Date(0).toISOString();
  await db.room.update({
    where: { code },
    data: { game: JSON.stringify(game), version: { increment: 1 } },
  });
}

beforeEach(async () => {
  await db.host.deleteMany();
  await db.rateLimit.deleteMany();
});
afterEach(async () => {
  await Promise.all(servers.splice(0).map((s) => s.onApplicationShutdown()));
});
afterAll(() => db.$disconnect());

test("another server sees the whole room", async () => {
  const a = boot();
  const { roomCode: code, hostToken } = await party(a);
  const player = await join(a, code, "Eleni", photo);
  const id = player.participant.id;
  await a.rooms.write(code, () => {
    a.games.enqueue(code, hostToken, "cup-tower");
    a.games.prize(code, hostToken, { action: "add", name: "Wine" });
    a.games.score(code, hostToken, { participantId: id, delta: 70 });
  });

  const b = boot();
  const again = await b.accounts.login(login);
  expect((await b.accounts.rooms(again.token)).rooms).toMatchObject([
    { roomCode: code, title: "Party" },
  ]);
  expect(await b.events.hostToken(code)).toBe(hostToken);
  await b.rooms.read(code.toLowerCase(), async () => {
    expect(
      b.events.participantForToken(code, player.sessionToken),
    ).toMatchObject({ firstName: "Eleni", employeeScore: 70, connected: true });
    expect((await b.events.photo(code, id)).mime).toBe("image/png");
    const game = b.games.hostState(code, hostToken);
    expect(game.queue.map((g) => g.id)).toEqual(["cup-tower"]);
    expect(game.prizes.map((p) => p.name)).toEqual(["Wine"]);
  });
});

test("people joining through different servers at once all get in", async () => {
  const apps = [boot(), boot(), boot()];
  const { roomCode } = await party(apps[0]!);
  await Promise.all(
    Array.from({ length: 30 }, (_, i) => join(apps[i % 3]!, roomCode, `P${i}`)),
  );
  for (const app of apps)
    expect((await lobby(app, roomCode)).participants).toHaveLength(30);
});

test("two people cannot take one name at the same moment", async () => {
  const [a, b] = [boot(), boot()];
  const { roomCode } = await party(a);
  const results = await Promise.allSettled([
    join(a, roomCode, "Eleni"),
    join(b, roomCode, "eleni"),
  ]);
  expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
});

test("sixty answers at once are each counted once", async () => {
  const [a, b] = [boot(), boot()];
  const { code, token, people } = await round(a, 60);
  // Wrong answers keep the question open, so every one has to be accepted.
  const send = (id: string, i: number) => {
    const app = i % 2 ? a : b;
    return app.rooms.write(code, () => app.games.playerInput(code, id, "nope"));
  };
  await Promise.all(people.map(send));
  const again = await Promise.allSettled(people.slice(0, 5).map(send));
  expect(again.every((r) => r.status === "rejected")).toBe(true);
  const game = await b.rooms.read(code, () => b.games.hostState(code, token));
  expect(Object.keys(game.privateState.submissions as object)).toHaveLength(60);
});

test("of two correct answers at once only the first scores, then the next question opens", async () => {
  const [a, b] = [boot(), boot()];
  const { code, token, people } = await round(a, 2, "who-is-it");
  const [first, second] = people as [string, string];
  const { items, index } = (await a.rooms.read(code, () => a.games.hostState(code, token)))
    .privateState.module as { items: SampleItem[]; index: number };
  const send = (app: App, id: string) =>
    app.rooms.write(code, () => app.games.playerInput(code, id, items[index]!.answer!.en));
  const sent = await Promise.allSettled([send(a, first), send(b, second)]);
  expect(sent.map((s) => s.status).sort()).toEqual(["fulfilled", "rejected"]);

  const late = sent[0]!.status === "rejected" ? first : second;
  const phone = await b.rooms.read(code, () => b.games.playerState(code, late)!);
  expect(phone.moduleState.submitted).toBe(false);
  // This is how a phone tells a closed question from an answer that got lost.
  expect(phone).toMatchObject({
    state: "ROUND_ACTIVE",
    timer: { endsAt: null, paused: false },
  });
  const scored = (await lobby(b, code)).participants.filter(
    (p) => p.employeeScore + p.audienceScore > 0,
  );
  expect(scored.map((p) => p.id)).toEqual([late === first ? second : first]);

  // The pause is over: everyone gets the next question and may answer again.
  await runOut(code);
  const next = await b.rooms.read(code, () => b.games.playerState(code, late)!);
  expect(next.moduleState).toMatchObject({ promptIndex: index + 1, submitted: false });
  expect(next.timer.endsAt).not.toBeNull();
});

test("in Fastest Finger everyone who is right scores, and a pause costs nothing", async () => {
  const app = boot();
  const { code, token, people } = await round(app, 3);
  const guest = await app.rooms.write(
    code,
    () => app.events.join(code, { firstName: "Guest", category: "GUEST" }).participant.id,
  );
  const send = (id: string, answer: string) =>
    app.rooms.write(code, () => app.games.playerInput(code, id, { answer }));
  const [one, two, three] = people as [string, string, string];
  await send(guest, "Mistletoe");
  await send(one, "Mistletoe");

  await app.rooms.write(code, () => app.games.control(code, token, "pause"));
  const later = Date.now() + 25_000;
  const clock = vi.spyOn(Date, "now").mockImplementation(() => later);
  try {
    await send(two, "Mistletoe");
    await app.rooms.write(code, () => app.games.control(code, token, "resume"));
    await send(three, "Mistletoe");
  } finally {
    clock.mockRestore();
  }

  const { participants } = await lobby(app, code);
  const points = (id: string) => participants.find((p) => p.id === id)!;
  for (const id of people) expect(points(id).employeeScore).toBeGreaterThan(90);
  expect(points(guest).audienceScore).toBe(10);
  const game = await app.rooms.read(code, () => app.games.publicStateFor(code));
  expect(game.cue).toMatch(/^correct:/);
  expect(game.moduleState.reveal).toBe("Mistletoe");
});

test("in Spin & Solve players keep sending letters, and one letter sent twice at once counts once", async () => {
  const [a, b] = [boot(), boot()];
  const { code, people } = await round(a, 2, "spin-and-solve");
  const [one, two] = people as [string, string];
  const send = (app: App, id: string, answer: string) =>
    app.rooms.write(code, () => app.games.playerInput(code, id, { answer }));
  const same = await Promise.allSettled([send(a, one, "M"), send(b, two, "M")]);
  expect(same.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
  await send(b, one, "E");
  await send(a, one, "Z");
  await expect(send(b, one, "R")).rejects.toThrow("Wait a moment");
  for (const letter of "RYCHISTA") await send(a, two, letter);
  await expect(send(a, two, "Q")).rejects.toThrow("closed");

  const scores = (await lobby(b, code)).participants.map((p) => p.employeeScore);
  // Nine letters at 10 points, and 100 for the last one.
  expect(scores[0]! + scores[1]!).toBe(190);
  const game = await b.rooms.read(code, () => b.games.publicStateFor(code));
  expect(game.cue).toMatch(/^correct:/);
  expect(game.moduleState.reveal).toBe("MERRY CHRISTMAS");
});

test("a round ends once, whoever asks first", async () => {
  const apps = [boot(), boot(), boot()];
  const { code } = await round(apps[0]!, 3);
  await runOut(code);
  const before = await version();
  const look = (app: App) =>
    app.rooms.read(code, () => ({
      game: app.games.publicStateFor(code),
      due: app.rooms.dueIn(code),
    }));
  const seen = await Promise.all([...apps, ...apps].map(look));
  expect(await version()).toBe(before + 1);
  for (const { game, due } of seen) {
    expect(game.cue).toMatch(/^buzzer:/);
    expect(due).toBeGreaterThan(2000);
  }
  await runOut(code);
  const { game } = await look(apps[1]!);
  expect(game.moduleState.promptIndex).toBe(1);
  expect(game.timer.endsAt).not.toBeNull();
});

test("phones asking together when a round ends share one change", async () => {
  const app = boot();
  const { code } = await round(app, 3);
  await runOut(code);
  const write = vi.spyOn(app.rooms, "write");
  await Promise.all(Array.from({ length: 20 }, () => lobby(app, code)));
  expect(write).toHaveBeenCalledTimes(1);
});

test("a refused action changes nothing", async () => {
  const app = boot();
  const { roomCode: code, hostToken } = await party(app);
  const before = await db.room.findFirstOrThrow();
  await expect(
    app.rooms.write(code, () => {
      app.events.toggleQr(code, hostToken);
      app.events.join(code, { firstName: "Maria", photoData: `${photo}\0` });
    }),
  ).rejects.toThrow("Photo must be");
  expect(await db.room.findFirstOrThrow()).toEqual(before);
  expect((await lobby(app, code)).qrVisible).toBe(true);
});

test("a server never answers with something older than the caller has heard of", async () => {
  const [a, b] = [boot(), boot()];
  const { roomCode } = await party(a);
  await lobby(b, roomCode);
  await join(a, roomCode, "Eleni");
  const heard = await version();
  expect((await lobby(b, roomCode, heard)).participants).toHaveLength(1);
});

test("phones that stop reporting in, or leave, no longer count as connected", async () => {
  const app = boot();
  const { roomCode: code } = await party(app);
  const { id } = (await join(app, code, "Eleni")).participant;
  const connected = async () => (await lobby(app, code)).counts.connected;
  expect(await connected()).toBe(1);
  await db.presence.updateMany({ data: { seenAt: new Date(Date.now() - 60_000) } });
  expect(await connected()).toBe(0);
  await app.rooms.touch(code, id);
  expect(await connected()).toBe(1);
  await app.rooms.write(code, () => app.events.disconnect(code, id));
  expect(await connected()).toBe(0);
  expect((await lobby(boot(), code)).counts.connected).toBe(0);
});

test("characters PostgreSQL dislikes do not stop a room from saving", async () => {
  const app = boot();
  const { roomCode: code, hostToken } = await party(app);
  const { id } = (await join(app, code, "Eleni")).participant;
  await app.rooms.write(code, () => {
    app.games.control(code, hostToken, "toggle-voting");
    app.games.audienceVote(code, id, "a\u0000b\ud800");
  });
  expect((await db.room.findFirstOrThrow()).game).toContain("a\\u0000b");
});

test("hosts only reach their own rooms", async () => {
  const app = boot();
  const { token, roomCode } = await party(app);
  const other = await app.accounts.signup({ ...login, email: "b@example.com" });
  expect(await app.accounts.ownedRoom(token, roomCode.toLowerCase())).toBe(
    roomCode,
  );
  await expect(app.accounts.ownedRoom(other.token, roomCode)).rejects.toThrow(
    "not in your account",
  );
  expect((await app.accounts.rooms(other.token)).rooms).toEqual([]);
});

test("login refuses wrong passwords, unknown emails and ended sessions", async () => {
  const { accounts } = boot();
  const { token } = await accounts.signup(login);
  await expect(accounts.signup(login)).rejects.toThrow("already has an account");
  await expect(
    accounts.login({ ...login, password: "wrong horse" }),
  ).rejects.toThrow("incorrect");
  await expect(
    accounts.login({ ...login, email: "nobody@example.com" }),
  ).rejects.toThrow("incorrect");
  await accounts.logout(token);
  await expect(accounts.authenticate(token)).rejects.toThrow("Log in");
});

test("login attempts add up across servers and start again afterwards", async () => {
  const limits = [boot(), boot()].map((app) => new LoginLimitStorage(app.storage));
  const hits = await Promise.all(
    Array.from({ length: 11 }, (_, i) => limits[i % 2]!.increment("a", 60_000, 10)),
  );
  expect(hits.filter((h) => h.isBlocked)).toHaveLength(1);
  expect((await limits[0]!.increment("b", 60_000, 10)).totalHits).toBe(1);
  await db.rateLimit.updateMany({ data: { expiresAt: new Date(0) } });
  expect((await limits[0]!.increment("a", 60_000, 10)).totalHits).toBe(1);
});

test("purged photos and deleted rooms leave the database", async () => {
  const app = boot();
  const { roomCode: code, hostToken } = await party(app);
  await join(app, code, "Eleni", photo);
  expect(await db.photo.count()).toBe(1);
  await app.rooms.write(code, () => app.events.purgePhotos(code, hostToken));
  expect(await db.photo.count()).toBe(0);
  await join(app, code, "Maria", photo);
  await app.events.remove(code);
  expect([await db.room.count(), await db.photo.count(), await db.presence.count()]).toEqual([0, 0, 0]);
  await expect(lobby(app, code)).rejects.toThrow("Room not found");
});

test("the host's song comes back whole on another server, and a new song replaces the old one", async () => {
  const app = boot();
  const { roomCode: code, hostToken: token } = await party(app);
  const { games, rooms } = app;
  const song = Buffer.from(Array.from({ length: 700_000 }, (_, i) => (i * 7) % 256));
  const pieces = [song.subarray(0, 360_000), song.subarray(360_000)];
  const upload = async () => {
    let id: string | undefined;
    for (const [part, piece] of pieces.entries())
      ({ id } = await rooms.write(code, () => games.saveMusicPart(code, token, { id, part, data: piece.toString("base64") })) as { id: string });
    await rooms.write(code, () => games.setMusic(code, token, { id, parts: pieces.length, type: "audio/mpeg", name: "Party song" }));
    return id!;
  };
  const first = await upload();
  const other = boot();
  const state = () => other.rooms.read(code, () => other.games.publicStateFor(code));
  const heard = await other.rooms.read(code, () => Promise.all([0, 1].map((part) => other.games.musicPart(code, first, part))));
  expect(Buffer.concat(heard).equals(song)).toBe(true);

  await rooms.write(code, () => games.setMusic(code, token, { volume: 4, playing: false, duringGames: true }));
  const second = await upload();
  expect(await db.photo.count()).toBe(2);
  // The new song starts, at the volume the host had chosen.
  expect(await app.rooms.read(code, () => app.games.publicStateFor(code).music)).toEqual({
    id: second, name: "Party song", type: "audio/mpeg", parts: 2, playing: true, volume: 1, duringGames: true,
  });
  expect(JSON.stringify(await state())).not.toContain(song.subarray(0, 60).toString("base64"));

  await rooms.write(code, () => games.removeMusic(code, token));
  expect(await db.photo.count()).toBe(0);
  expect(await app.rooms.read(code, () => app.games.publicStateFor(code).music)).toBeUndefined();
});

test("only the host can change the music, and only to a song", async () => {
  const app = boot();
  const { roomCode: code, hostToken: token } = await party(app);
  const { games, rooms } = app;
  const write = (work: () => unknown) => rooms.write(code, async () => work());
  const id = "3f1c2b8e-9d4a-4c7e-8b1a-2e5f6a7b8c9d";
  await expect(write(() => games.saveMusicPart(code, "guess", { part: 0, data: "AAAA" }))).rejects.toThrow("Host authentication");
  await expect(write(() => games.removeMusic(code, "guess"))).rejects.toThrow("Host authentication");
  for (const bad of [{ part: 32, data: "AAAA" }, { part: -1, data: "AAAA" }, { part: 0, data: "<b>" }, { part: 0, data: "A".repeat(500_001) }, { part: 0, data: "AAAA", id: "../x" }])
    await expect(write(() => games.saveMusicPart(code, token, bad))).rejects.toThrow("could not be saved");
  await expect(write(() => games.setMusic(code, token, { id, parts: 1, type: "text/html" }))).rejects.toThrow("audio file");
  await expect(write(() => games.setMusic(code, token, { playing: true }))).rejects.toThrow("Upload a song first");
  expect(await db.photo.count()).toBe(0);
});
