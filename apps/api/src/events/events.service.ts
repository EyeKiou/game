/* eslint-disable no-control-regex -- Strip control characters from user input. */
import {
  Injectable,
  UnauthorizedException,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from "@nestjs/common";
import {
  randomBytes,
  randomInt,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import type {
  GameState,
  Language,
  LobbySnapshot,
  Participant,
  ParticipantCategory,
  ParticipantStatus,
  PublicLobbySnapshot,
} from "@gameon/types";
import { RoomsService } from "../storage/rooms.service";
import { StorageService } from "../storage/storage.service";

type StoredParticipant = Participant & {
  token: string;
  /** The picture itself stays in storage. */
  hasPhoto?: boolean;
  /** Goes up with every new selfie so browsers do not show a cached one. */
  photoVersion?: number;
};
export type EventRoom = {
  id: string;
  title: string;
  roomCode: string;
  hostToken: string;
  state: GameState;
  qrVisible: boolean;
  participants: Map<string, StoredParticipant>;
};
export type SavedRoom = Omit<EventRoom, "participants"> & {
  participants: StoredParticipant[];
};
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const cleanName = (s: string) =>
  s
    .normalize("NFKC")
    .replace(/[<>\u0000-\u001f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 32);
const cleanDepartment = (s: unknown) =>
  String(s ?? "")
    .replace(/[<>\u0000-\u001f]/g, "")
    .trim()
    .slice(0, 60);
const cleanAvatar = (s: unknown) => String(s || "🎉").slice(0, 8);

@Injectable()
export class EventsService {
  constructor(
    private readonly storage: StorageService,
    private readonly rooms: RoomsService,
  ) {}
  async create(titleInput: string, hostId: string) {
    const title = String(titleInput ?? "")
      .trim()
      .replace(/[<>\u0000-\u001f]/g, "")
      .slice(0, 100);
    if (!title) throw new BadRequestException("Event title is required");
    const hostToken = randomBytes(32).toString("base64url");
    const room: Omit<SavedRoom, "roomCode"> = {
      id: randomUUID(),
      title,
      hostToken,
      state: "LOBBY",
      qrVisible: true,
      participants: [],
    };
    let roomCode = "";
    do {
      roomCode = Array.from(
        { length: 6 },
        () => alphabet[randomInt(alphabet.length)],
      ).join("");
    } while (
      !(await this.storage.createRoom(roomCode, hostId, { ...room, roomCode }))
    );
    return { roomCode, title, hostToken, id: room.id };
  }
  hostToken(code: string) {
    return this.rooms.read(code, () => this.room(code).hostToken);
  }
  async remove(code: string) {
    await this.storage.deleteRoom(code);
    this.rooms.forget(code);
  }
  snapshot(code: string): LobbySnapshot {
    const room = this.room(code);
    const participants = [...room.participants.values()]
      .filter((p) => p.status !== "KICKED" && p.status !== "REJECTED")
      .map((p) => this.publicParticipant(p, code));
    const connected = participants.filter((p) => p.connected);
    return {
      id: room.id,
      title: room.title,
      roomCode: room.roomCode,
      state: room.state,
      qrVisible: room.qrVisible,
      participants,
      counts: {
        connected: connected.length,
        employees: connected.filter((p) => p.category === "EMPLOYEE").length,
        guests: connected.filter((p) => p.category === "GUEST").length,
      },
    };
  }
  publicSnapshot(code: string): PublicLobbySnapshot {
    const snapshot = this.snapshot(code);
    return {
      ...snapshot,
      participants: snapshot.participants.map(
        ({
          status: _status,
          timesSelected: _times,
          employeeScore: _employee,
          audienceScore: _audience,
          competitionStatus: _competition,
          teamId: _team,
          ...participant
        }) => participant,
      ),
    };
  }
  join(
    code: string,
    input: {
      firstName: string;
      department?: string;
      language?: Language;
      category?: ParticipantCategory;
      avatar?: string;
      photoData?: string;
      token?: string;
    } = { firstName: "" },
  ) {
    const room = this.room(code);
    if (input.token) {
      const existing = [...room.participants.values()].find((p) =>
        this.safeEqual(p.token, input.token!),
      );
      if (
        existing &&
        existing.status !== "KICKED" &&
        existing.status !== "REJECTED"
      ) {
        this.setConnected(code, existing.id);
        return {
          participant: this.publicParticipant(existing, code),
          sessionToken: existing.token,
        };
      }
    }
    const firstName = this.availableName(room, input.firstName);
    const token = randomBytes(32).toString("base64url");
    const category: ParticipantCategory =
      input.category === "GUEST" ? "GUEST" : "EMPLOYEE";
    const photoData = this.validatePhoto(input.photoData);
    const participant: StoredParticipant = {
      id: randomUUID(),
      firstName,
      department: cleanDepartment(input.department),
      language: input.language === "el" ? "el" : "en",
      category,
      status: category === "GUEST" ? "APPROVED" : "PENDING",
      avatar: cleanAvatar(input.avatar),
      connected: true,
      createdAt: new Date().toISOString(),
      timesSelected: 0,
      employeeScore: 0,
      audienceScore: 0,
      competitionStatus: "ACTIVE",
      token,
    };
    if (photoData) this.setPhoto(room, participant, photoData);
    room.participants.set(participant.id, participant);
    this.setConnected(code, participant.id);
    this.save(room);
    return {
      participant: this.publicParticipant(participant, code),
      sessionToken: token,
    };
  }
  /** Players edit their own details. Fields left out stay as they are; category stays with the host. */
  updateProfile(
    code: string,
    token: string,
    input: {
      firstName?: string;
      department?: string;
      language?: Language;
      avatar?: string;
      /** null removes the selfie. */
      photoData?: string | null;
    } = {},
  ) {
    const { id } = this.participantForToken(code, token);
    const room = this.room(code);
    const p = this.participant(code, id);
    // Validate everything first so a refused request changes nothing.
    const firstName =
      input.firstName === undefined
        ? p.firstName
        : this.availableName(room, input.firstName, id);
    const photoData = this.validatePhoto(input.photoData);
    p.firstName = firstName;
    if (input.photoData !== undefined) this.setPhoto(room, p, photoData);
    if (input.department !== undefined)
      p.department = cleanDepartment(input.department);
    if (input.language === "en" || input.language === "el")
      p.language = input.language;
    if (input.avatar) p.avatar = cleanAvatar(input.avatar);
    this.save(room);
    return this.publicParticipant(p, code);
  }
  /** Marks a player's phone as here, from this request on. */
  setConnected(code: string, id: string) {
    this.participant(code, id).connected = true;
    this.rooms.scope(code).seen.add(id);
  }
  disconnect(code: string, id: string) {
    this.participant(code, id).connected = false;
    this.rooms.scope(code).left.add(id);
  }
  authorize(code: string, token: string) {
    const room = this.room(code);
    if (!token || !this.safeEqual(room.hostToken, token))
      throw new UnauthorizedException("Host authentication required");
    return room;
  }
  moderate(
    code: string,
    hostToken: string,
    id: string,
    action: string,
    value?: string,
  ) {
    const room = this.authorize(code, hostToken);
    const p = this.participant(code, id);
    switch (action) {
      case "approve":
        p.status = "APPROVED";
        break;
      case "reject":
        p.status = "REJECTED";
        p.connected = false;
        break;
      case "kick":
        p.status = "KICKED";
        p.connected = false;
        break;
      case "category":
        if (value !== "EMPLOYEE" && value !== "GUEST")
          throw new BadRequestException("Invalid category");
        p.category = value;
        if (p.category === "GUEST") p.status = "APPROVED";
        break;
      case "name":
        p.firstName = this.availableName(room, value, p.id);
        break;
      case "delete-photo":
        this.setPhoto(room, p);
        break;
      default:
        throw new BadRequestException("Unknown moderation action");
    }
    this.save(room);
    return this.publicParticipant(p, code);
  }
  toggleQr(code: string, token: string) {
    const room = this.authorize(code, token);
    room.qrVisible = !room.qrVisible;
    this.save(room);
    return room.qrVisible;
  }
  purgePhotos(code: string, token: string) {
    const room = this.authorize(code, token);
    for (const p of room.participants.values()) this.setPhoto(room, p);
    this.save(room);
  }
  async photo(code: string, id: string) {
    const photo = await this.storage.photo(
      this.room(code).roomCode,
      this.participant(code, id).id,
    );
    if (!photo) throw new NotFoundException();
    const [meta = "", data = ""] = photo.split(",");
    return {
      mime: meta.match(/data:(.*?);/)?.[1] ?? "image/jpeg",
      data: Buffer.from(data, "base64"),
    };
  }
  participantForToken(code: string, token: string) {
    const p = this.playerSession(code, token);
    if (p.status === "KICKED" || p.status === "REJECTED")
      throw new UnauthorizedException("Invalid player session");
    return p;
  }
  /** Also finds players who were removed, so their phone can say so. */
  playerSession(code: string, token: string) {
    const p = [...this.room(code).participants.values()].find((x) =>
      this.safeEqual(x.token, String(token ?? "")),
    );
    if (!p) throw new UnauthorizedException("Invalid player session");
    return this.publicParticipant(p, code);
  }
  competitionParticipants(code: string) {
    return this.snapshot(code).participants;
  }
  updateCompetitionParticipant(
    code: string,
    id: string,
    changes: Partial<
      Pick<
        Participant,
        | "timesSelected"
        | "employeeScore"
        | "audienceScore"
        | "competitionStatus"
        | "teamId"
      >
    >,
  ) {
    const p = this.participant(code, id);
    Object.assign(p, changes);
    this.save(this.room(code));
    return this.publicParticipant(p, code);
  }
  private room(code: string) {
    return this.rooms.scope(code).event;
  }
  private save(room: EventRoom) {
    this.rooms.scope(room.roomCode).changed = true;
  }
  private setPhoto(room: EventRoom, p: StoredParticipant, data?: string) {
    this.rooms.scope(room.roomCode).photos.set(p.id, data ?? null);
    p.hasPhoto = !!data;
    p.photoVersion = (p.photoVersion ?? 0) + 1;
  }
  private participant(code: string, id: string) {
    const p = this.room(code).participants.get(id);
    if (!p) throw new NotFoundException("Participant not found");
    return p;
  }
  /** The cleaned name, refused if it is empty or someone else in the room has it. */
  private availableName(room: EventRoom, value: unknown, ownId?: string) {
    const firstName = cleanName(String(value ?? ""));
    if (!firstName) throw new BadRequestException("First name is required");
    if (
      [...room.participants.values()].some(
        (p) =>
          p.id !== ownId &&
          p.status !== "KICKED" &&
          p.status !== "REJECTED" &&
          p.firstName.toLocaleLowerCase() === firstName.toLocaleLowerCase(),
      )
    )
      throw new ConflictException("That name is already in this room");
    return firstName;
  }
  private publicParticipant(p: StoredParticipant, code: string): Participant {
    const { token: _token, hasPhoto, photoVersion = 0, ...safe } = p;
    return {
      ...safe,
      ...(hasPhoto
        ? {
            photoUrl: `/api/events/${this.room(code).roomCode}/participants/${p.id}/photo?v=${photoVersion}`,
          }
        : {}),
    };
  }
  private validatePhoto(value?: string | null) {
    if (!value) return undefined;
    if (
      typeof value !== "string" ||
      !/^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(value) ||
      value.length > 500_000
    )
      throw new BadRequestException(
        "Photo must be a compressed JPEG, PNG, or WebP under 375 KB",
      );
    return value;
  }
  private safeEqual(a: string, b: string) {
    const x = Buffer.from(a);
    const y = Buffer.from(b);
    return x.length === y.length && timingSafeEqual(x, y);
  }
}
