import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { AsyncLocalStorage } from "node:async_hooks";
import type { EventRoom, SavedRoom } from "../events/events.service";
import type { EngineRoom } from "../games/games.service";
import { StorageService } from "./storage.service";

type Row = {
  version: number;
  event: string | null;
  game: string | null;
  online: string[];
};
/** The room as last read from the database, and when that was. */
type Copy = {
  version: number;
  event: string;
  game: string | null;
  online: Set<string>;
  checkedAt: number;
  scope: RoomScope;
};

/** One room while a request works on it. */
export class RoomScope {
  changed = false;
  /** Pictures to store with this change. `null` removes one. */
  readonly photos = new Map<string, string | null>();
  /** Players who reported in with this request. */
  readonly seen = new Set<string>();
  /** Players who closed the page. */
  readonly left = new Set<string>();
  /** True when phones would see no difference, so only the TV and host are told. */
  screensOnly = false;
  /** Set when a timer ran out on the way in; every screen has to know. */
  timerRan = false;
  constructor(
    readonly event: EventRoom,
    readonly game: Partial<EngineRoom>,
    readonly version: number,
  ) {}
}

/** Players count as connected for this long after their phone last reported in. */
export const ONLINE_SECONDS = 45;
/** How long a copy may answer requests that already know its version. */
const FRESH_MS = 5000;
const MAX_COPIES = 50;

/**
 * Rooms live in the database, not in this process: any server can answer any
 * request. A change locks the room's row, so changes happen one at a time.
 */
@Injectable()
export class RoomsService {
  private readonly current = new AsyncLocalStorage<RoomScope>();
  private readonly copies = new Map<string, Copy>();
  private readonly reading = new Map<string, Promise<Copy>>();
  private readonly queues = new Map<string, Promise<unknown>>();
  private readonly ending = new Map<string, Promise<void>>();
  private hasRealtime?: Promise<boolean>;
  private timers = {
    dueAt: (_scope: RoomScope): number | null => null,
    run: (_code: string) => {},
  };
  constructor(private readonly storage: StorageService) {}

  /** The games service runs the round timers through this. */
  useTimers(timers: typeof this.timers) {
    this.timers = timers;
  }
  /** The room this request works on. */
  scope(code: string) {
    const scope = this.current.getStore();
    if (!scope || scope.event.roomCode !== normal(code))
      throw new NotFoundException("Room not found");
    return scope;
  }
  /** Milliseconds until the room changes by itself, or null. */
  dueIn(code: string) {
    const at = this.timers.dueAt(this.scope(code));
    return at === null ? null : Math.max(0, at - Date.now());
  }

  /** Runs `work` on an up-to-date copy. `known` is a version the caller has heard of. */
  async read<T>(codeInput: string, work: () => T | Promise<T>, known = 0) {
    const code = normal(codeInput);
    let copy = this.copies.get(code);
    if (
      !copy ||
      !known ||
      copy.version < known ||
      Date.now() - copy.checkedAt > FRESH_MS
    )
      copy = await this.refresh(code, known);
    if (this.isDue(copy.scope)) {
      await this.runTimers(code);
      copy = this.copies.get(code) ?? (await this.refresh(code, known));
    }
    return this.current.run(copy.scope, async () => work());
  }

  /** Runs `work` with the room locked, then saves it and tells the screens. */
  write<T>(codeInput: string, work: () => T | Promise<T>): Promise<T> {
    const code = normal(codeInput);
    // Waiting here rather than on the row lock keeps database connections free.
    const before = this.queues.get(code) ?? Promise.resolve();
    const result = before.then(() => this.change(code, work));
    const settled = result.catch(() => undefined);
    this.queues.set(code, settled);
    void settled.then(() => {
      if (this.queues.get(code) === settled) this.queues.delete(code);
    });
    return result;
  }

  /** Notes that a phone is still here, without touching the room itself. */
  async touch(code: string, participantId: string) {
    await this.storage.db.$executeRaw`${seen(normal(code), [participantId])}`;
  }
  forget(code: string) {
    this.copies.delete(normal(code));
  }

  private async change<T>(code: string, work: () => T | Promise<T>) {
    if (!validCode(code)) throw new NotFoundException("Room not found");
    const realtime = await this.realtime();
    const { result, copy } = await this.storage.db.$transaction(
      async (tx) => {
        const known = this.copies.get(code);
        const [row] = await tx.$queryRaw<Row[]>`
          ${select(code, known?.version)} for update of r`;
        if (!row) throw new NotFoundException("Room not found");
        const event = row.event ?? known!.event;
        const game = row.event === null ? known!.game : row.game;
        const online = new Set(row.online);
        const scope = open(event, game, row.version, online);
        const result = await this.current.run(scope, async () => {
          if (this.isDue(scope)) {
            this.timers.run(code);
            scope.timerRan = scope.changed = true;
          }
          return work();
        });
        const copy = { event, game, online, version: row.version };
        if (scope.changed || scope.photos.size) {
          copy.version += 1;
          copy.event = JSON.stringify({
            ...scope.event,
            participants: [...scope.event.participants.values()],
          } satisfies SavedRoom);
          copy.game = JSON.stringify(scope.game);
          await tx.$executeRaw`
            update rooms set version = ${copy.version}, title = ${scope.event.title},
              event = ${copy.event}, game = ${copy.game}
            where code = ${code}`;
          for (const [participantId, data] of scope.photos) {
            const key = { roomCode: code, participantId };
            if (data === null) await tx.photo.deleteMany({ where: key });
            else
              await tx.photo.upsert({
                where: { roomCode_participantId: key },
                create: { ...key, data },
                update: { data },
              });
          }
        }
        if (scope.seen.size) {
          await tx.$executeRaw`${seen(code, [...scope.seen])}`;
          for (const id of scope.seen) online.add(id);
        }
        for (const id of scope.left) {
          await tx.presence.deleteMany({
            where: { roomCode: code, participantId: id },
          });
          online.delete(id);
        }
        const news =
          scope.changed || scope.photos.size || scope.seen.size || scope.left.size;
        if (realtime && news) {
          const topic =
            scope.screensOnly && !scope.timerRan
              ? `room:${code}:screens`
              : `room:${code}`;
          // Only the version is sent. Each screen then asks for what it may see.
          await tx.$executeRaw`
            select realtime.send(jsonb_build_object('version', ${copy.version}::int),
              'changed', ${topic}::text, false)`;
        }
        return { result, copy };
      },
      { maxWait: 10_000, timeout: 15_000 },
    );
    this.keep(code, copy);
    return result;
  }

  /** Every screen asks when a round ends. One change is enough for all of them. */
  private runTimers(code: string) {
    let running = this.ending.get(code);
    if (!running) {
      running = this.write(code, () => undefined).finally(() =>
        this.ending.delete(code),
      );
      this.ending.set(code, running);
    }
    return running;
  }
  /** Requests arriving together share one query. */
  private async refresh(code: string, known: number): Promise<Copy> {
    if (!validCode(code)) throw new NotFoundException("Room not found");
    const shared = this.reading.get(code);
    if (shared) {
      const copy = await shared;
      if (copy.version >= known) return copy;
    }
    const reading = this.load(code).finally(() => {
      if (this.reading.get(code) === reading) this.reading.delete(code);
    });
    this.reading.set(code, reading);
    return reading;
  }
  private async load(code: string) {
    const known = this.copies.get(code);
    const [row] = await this.storage.db.$queryRaw<Row[]>`${select(code, known?.version)}`;
    if (!row) {
      this.copies.delete(code);
      throw new NotFoundException("Room not found");
    }
    return this.keep(code, {
      version: row.version,
      event: row.event ?? known!.event,
      game: row.event === null ? known!.game : row.game,
      online: new Set(row.online),
    });
  }
  /** Keeps the newest copy; a slow read never replaces a newer change. */
  private keep(code: string, next: Omit<Copy, "checkedAt" | "scope">) {
    const old = this.copies.get(code);
    if (old && old.version > next.version) return old;
    const copy: Copy = {
      ...next,
      checkedAt: Date.now(),
      scope: open(next.event, next.game, next.version, next.online),
    };
    this.copies.delete(code);
    this.copies.set(code, copy);
    if (this.copies.size > MAX_COPIES)
      this.copies.delete(this.copies.keys().next().value!);
    return copy;
  }
  private isDue(scope: RoomScope) {
    const at = this.timers.dueAt(scope);
    return at !== null && Date.now() >= at;
  }
  /** Plain PostgreSQL has no Realtime; screens then check for changes themselves. */
  private realtime() {
    this.hasRealtime ??= this.storage.db.$queryRaw<Array<{ found: boolean }>>`
      select to_regprocedure('realtime.send(jsonb,text,text,boolean)') is not null as found`
      .then(([row]) => !!row?.found)
      .catch((error) => {
        this.hasRealtime = undefined;
        throw error;
      });
    return this.hasRealtime;
  }
}

const normal = (code: unknown) => String(code ?? "").toUpperCase();
const validCode = (code: string) => /^[A-Z0-9]{6}$/.test(code);

/** The room and who is online. Text the caller already has is not sent again. */
const select = (code: string, known = -1) => Prisma.sql`
  select r.version,
    case when r.version = ${known} then null else r.event end as event,
    case when r.version = ${known} then null else r.game end as game,
    array(select p.participant_id from presence p where p.room_code = r.code
      and p.seen_at > now() - make_interval(secs => ${ONLINE_SECONDS}::int)) as online
  from rooms r where r.code = ${code}`;

const seen = (code: string, ids: string[]) => Prisma.sql`
  insert into presence (room_code, participant_id, seen_at)
  select ${code}, id, now() from unnest(${ids}::text[]) as id
  where exists (select 1 from rooms where code = ${code})
  on conflict (room_code, participant_id) do update set seen_at = excluded.seen_at`;

function open(
  event: string,
  game: string | null,
  version: number,
  online: Set<string>,
) {
  const saved = JSON.parse(event) as SavedRoom;
  return new RoomScope(
    {
      ...saved,
      participants: new Map(
        saved.participants.map((p) => [
          p.id,
          { ...p, connected: online.has(p.id) },
        ]),
      ),
    },
    game ? JSON.parse(game) : {},
    version,
  );
}
