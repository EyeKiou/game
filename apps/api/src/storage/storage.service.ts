import {
  Injectable,
  Logger,
  OnApplicationShutdown,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

export type HostAccount = { id: string; email: string };

/** What changed in one room since it was last written. `null` removes a photo. */
type Change = {
  event?: () => { title: string };
  game?: () => unknown;
  photos: Map<string, string | null>;
};

/** The only place that talks to PostgreSQL. Rooms are stored whole, as JSON. */
@Injectable()
export class StorageService
  implements OnModuleInit, OnModuleDestroy, OnApplicationShutdown
{
  private readonly logger = new Logger(StorageService.name);
  private readonly db = new PrismaClient();
  private readonly pending = new Map<string, Change>();
  private writing = Promise.resolve();
  private timer?: NodeJS.Timeout;

  async onModuleInit() {
    await this.db.$connect();
  }
  onModuleDestroy() {
    return this.flush();
  }
  /** The server has stopped taking requests, so nothing new can arrive. */
  async onApplicationShutdown() {
    await this.flush();
    clearTimeout(this.timer);
    await this.db.$disconnect();
  }

  /** False when the email is taken. */
  async createHost(host: HostAccount, passwordHash: string) {
    const { count } = await this.db.host.createMany({
      data: [{ ...host, passwordHash }],
      skipDuplicates: true,
    });
    return count > 0;
  }
  hostByEmail(email: string) {
    return this.db.host.findUnique({ where: { email } });
  }
  async createSession(tokenHash: string, hostId: string, expiresAt: Date) {
    await this.db.hostSession.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
    await this.db.hostSession.create({ data: { tokenHash, hostId, expiresAt } });
  }
  async hostBySession(tokenHash: string): Promise<HostAccount | undefined> {
    const session = await this.db.hostSession.findUnique({
      where: { tokenHash, expiresAt: { gt: new Date() } },
      select: { host: { select: { id: true, email: true } } },
    });
    return session?.host;
  }
  async deleteSession(tokenHash: string) {
    await this.db.hostSession.deleteMany({ where: { tokenHash } });
  }

  async createRoom(code: string, hostId: string, event: { title: string }) {
    await this.db.room.create({
      data: { code, hostId, title: event.title, event: JSON.stringify(event) },
    });
  }
  async roomsOf(hostId: string) {
    const rooms = await this.db.room.findMany({
      where: { hostId },
      select: { code: true, title: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });
    return rooms.map(({ code, ...room }) => ({ roomCode: code, ...room }));
  }
  async ownsRoom(hostId: string, code: string) {
    return (await this.db.room.count({ where: { code, hostId } })) > 0;
  }
  async deleteRoom(code: string) {
    await this.db.room.deleteMany({ where: { code } });
    this.pending.delete(code);
  }
  async loadRoom<E, G>(code: string) {
    const row = await this.db.room.findUnique({
      where: { code },
      select: { event: true, game: true },
    });
    return (
      row && {
        event: JSON.parse(row.event) as E,
        game: (row.game ? JSON.parse(row.game) : {}) as G,
      }
    );
  }

  /** Saves shortly, so a burst of answers is one write. `read` runs at that moment. */
  saveEvent(code: string, read: () => { title: string }) {
    this.change(code).event = read;
  }
  saveGame(code: string, read: () => unknown) {
    this.change(code).game = read;
  }
  savePhoto(code: string, participantId: string, data?: string) {
    this.change(code).photos.set(participantId, data ?? null);
  }
  async photo(code: string, participantId: string) {
    // A new selfie is asked for at once, often before it has been written.
    await this.writing;
    const waiting = this.pending.get(code)?.photos.get(participantId);
    if (waiting !== undefined) return waiting;
    const row = await this.db.photo.findUnique({
      where: { roomCode_participantId: { roomCode: code, participantId } },
    });
    return row?.data;
  }

  /** Writes run one after another, so an older state never lands on a newer one. */
  flush() {
    clearTimeout(this.timer);
    this.timer = undefined;
    this.writing = this.writing.then(() => this.writeAll());
    return this.writing;
  }
  private change(code: string) {
    let change = this.pending.get(code);
    if (!change) this.pending.set(code, (change = { photos: new Map() }));
    this.timer ??= setTimeout(() => void this.flush(), 300);
    return change;
  }
  private async writeAll() {
    const batch = [...this.pending];
    this.pending.clear();
    for (const [code, change] of batch)
      try {
        await this.write(code, change);
      } catch (error) {
        // The show goes on from memory while this keeps trying.
        this.logger.error(`Could not save room ${code}`, error);
        const newer = this.pending.get(code);
        this.pending.set(code, {
          ...change,
          ...newer,
          photos: new Map([...change.photos, ...(newer?.photos ?? [])]),
        });
        this.timer ??= setTimeout(() => void this.flush(), 5000);
      }
  }
  private write(code: string, change: Change) {
    const event = change.event?.();
    const data = {
      ...(event && { title: event.title, event: JSON.stringify(event) }),
      ...(change.game && { game: JSON.stringify(change.game()) }),
    };
    return this.db.$transaction(
      async (tx) => {
        // A change that is only pictures has nothing to update, and Prisma then reports
        // no rows, so check that the room still exists instead.
        const count = Object.keys(data).length
          ? (await tx.room.updateMany({ where: { code }, data })).count
          : await tx.room.count({ where: { code } });
        if (!count) return; // The room was deleted in the meantime.
        for (const [participantId, photo] of change.photos) {
          const key = { roomCode: code, participantId };
          if (photo === null) await tx.photo.deleteMany({ where: key });
          else
            await tx.photo.upsert({
              where: { roomCode_participantId: key },
              create: { ...key, data: photo },
              update: { data: photo },
            });
        }
      },
      { timeout: 30_000 },
    );
  }
}
