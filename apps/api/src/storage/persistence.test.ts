import { Logger } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { afterAll, afterEach, beforeEach, expect, test, vi } from "vitest";
import { AccountsService } from "../accounts/accounts.service";
import { EventsService } from "../events/events.service";
import { GamesService } from "../games/games.service";
import { RealtimeGateway } from "../realtime/realtime.gateway";
import { StorageService } from "./storage.service";

const login = { email: "host@example.com", password: "correct horse" };
const photo = "data:image/png;base64,AAAA";
const db = new PrismaClient();
let storage: StorageService;

/** A fresh server on the same database. */
function boot() {
  storage = new StorageService();
  const events = new EventsService(storage);
  const games = new GamesService(events, new RealtimeGateway(events), storage);
  return { accounts: new AccountsService(storage), events, games };
}
async function party({ accounts, events, games }: ReturnType<typeof boot>) {
  const { token } = await accounts.signup(login);
  const host = await accounts.authenticate(token);
  const room = await events.create("Party", host.id);
  games.initialize(room.roomCode);
  return { token, ...room };
}
beforeEach(async () => {
  await db.host.deleteMany();
});
afterEach(async () => {
  vi.restoreAllMocks();
  await storage.onApplicationShutdown();
});
afterAll(() => db.$disconnect());

test("a room comes back complete after a restart", async () => {
  let app = boot();
  const { roomCode, hostToken } = await party(app);
  const player = app.events.join(roomCode, {
    firstName: "Eleni",
    photoData: photo,
  });
  const id = player.participant.id;
  app.games.enqueue(roomCode, hostToken, "cup-tower");
  app.games.prize(roomCode, hostToken, { action: "add", name: "Wine" });
  app.games.score(roomCode, hostToken, { participantId: id, delta: 70 });
  await storage.onApplicationShutdown();

  app = boot();
  const again = await app.accounts.login(login);
  expect((await app.accounts.rooms(again.token)).rooms).toMatchObject([
    { roomCode, title: "Party" },
  ]);
  expect(await app.events.hostToken(roomCode)).toBe(hostToken);
  expect(
    app.events.participantForToken(roomCode, player.sessionToken),
  ).toMatchObject({ firstName: "Eleni", employeeScore: 70, connected: false });
  expect((await app.events.photo(roomCode, id)).mime).toBe("image/png");
  const game = app.games.hostState(roomCode, hostToken);
  expect(game.queue.map((g) => g.id)).toEqual(["cup-tower"]);
  expect(game.prizes.map((p) => p.name)).toEqual(["Wine"]);
});

test("people arriving together after a restart share one room", async () => {
  let app = boot();
  const { roomCode } = await party(app);
  await storage.onApplicationShutdown();

  app = boot();
  await Promise.all(
    ["Eleni", "Maria", "Nikos"].map(async (firstName) => {
      await app.events.open(roomCode.toLowerCase());
      app.events.join(roomCode, { firstName });
    }),
  );
  expect(app.events.snapshot(roomCode).participants).toHaveLength(3);
});

test("a failed write is kept and tried again", async () => {
  const app = boot();
  const { roomCode } = await party(app);
  vi.spyOn(Logger.prototype, "error").mockImplementation(() => undefined);
  vi.spyOn(
    storage as unknown as { write: () => Promise<void> },
    "write",
  ).mockRejectedValueOnce(new Error("database is away"));
  const { id } = app.events.join(roomCode, {
    firstName: "Eleni",
    photoData: photo,
  }).participant;
  await storage.flush();
  expect(await db.photo.count()).toBe(0);
  expect((await app.events.photo(roomCode, id)).mime).toBe("image/png");
  await storage.flush();
  expect(await db.photo.count()).toBe(1);
  expect((await db.room.findFirstOrThrow()).event).toContain("Eleni");
});

test("characters PostgreSQL dislikes do not stop a room from saving", async () => {
  const app = boot();
  const { roomCode, hostToken } = await party(app);
  const { id } = app.events.join(roomCode, { firstName: "Eleni" }).participant;
  app.games.control(roomCode, hostToken, "toggle-voting");
  app.games.audienceVote(roomCode, id, "a\u0000b\ud800");
  await storage.flush();
  expect((await db.room.findFirstOrThrow()).game).toContain("a\\u0000b");
  expect(() =>
    app.events.join(roomCode, { firstName: "Maria", photoData: `${photo}\0` }),
  ).toThrow("Photo must be");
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

test("purged photos and deleted rooms leave the database", async () => {
  const { events, ...app } = boot();
  const { roomCode, hostToken } = await party({ events, ...app });
  events.join(roomCode, { firstName: "Eleni", photoData: photo });
  await storage.flush();
  expect(await db.photo.count()).toBe(1);
  events.purgePhotos(roomCode, hostToken);
  await storage.flush();
  expect(await db.photo.count()).toBe(0);
  events.join(roomCode, { firstName: "Maria", photoData: photo });
  await events.remove(roomCode);
  await storage.flush();
  expect(await db.room.count()).toBe(0);
  expect(await db.photo.count()).toBe(0);
  await expect(events.open(roomCode)).rejects.toThrow("Room not found");
});
