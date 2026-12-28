import { Injectable, OnApplicationShutdown } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import type { SavedRoom } from "../events/events.service";

export type HostAccount = { id: string; email: string };

/** Accounts, room ownership and pictures. RoomsService handles what happens in a room. */
@Injectable()
export class StorageService implements OnApplicationShutdown {
  /** Connects on first use. */
  readonly db = new PrismaClient();

  onApplicationShutdown() {
    return this.db.$disconnect();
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

  /** False when the code is taken. */
  async createRoom(code: string, hostId: string, event: SavedRoom) {
    const { count } = await this.db.room.createMany({
      data: [{ code, hostId, title: event.title, event: JSON.stringify(event) }],
      skipDuplicates: true,
    });
    return count > 0;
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
  }
  async photo(roomCode: string, participantId: string) {
    const row = await this.db.photo.findUnique({
      where: { roomCode_participantId: { roomCode, participantId } },
    });
    return row?.data;
  }
}
