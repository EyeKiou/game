import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import {
  createHash,
  randomBytes,
  randomUUID,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { type HostAccount, StorageService } from "../storage/storage.service";

export type Credentials = { email: string; password: string };

const sessionMs = 30 * 24 * 60 * 60 * 1000;
const cost = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, 32, cost, (error, key) =>
      error ? reject(error) : resolve(key),
    ),
  );
const hashToken = (token: unknown) =>
  createHash("sha256")
    .update(String(token ?? ""))
    .digest("hex");

@Injectable()
export class AccountsService {
  constructor(private readonly storage: StorageService) {}

  async signup(input: Credentials) {
    const { email, password } = this.read(input);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)
      throw new BadRequestException("Enter a valid email address");
    if (password.length < 8 || password.length > 200)
      throw new BadRequestException("Use a password of 8 characters or more");
    const salt = randomBytes(16);
    const key = await derive(password, salt);
    const host = { id: randomUUID(), email };
    const created = await this.storage.createHost(
      host,
      `${salt.toString("base64")}:${key.toString("base64")}`,
    );
    if (!created)
      throw new ConflictException(
        "This email already has an account. Log in instead.",
      );
    return this.startSession(host);
  }
  async login(input: Credentials) {
    const { email, password } = this.read(input);
    const host = await this.storage.hostByEmail(email);
    const [salt = "", key = ""] = host?.passwordHash.split(":") ?? [];
    // Unknown emails take as long as wrong passwords, so they cannot be told apart.
    const actual = await derive(password.slice(0, 200), Buffer.from(salt, "base64"));
    const expected = Buffer.from(key, "base64");
    if (
      !host ||
      expected.length !== actual.length ||
      !timingSafeEqual(expected, actual)
    )
      throw new UnauthorizedException("Email or password is incorrect");
    return this.startSession(host);
  }
  async logout(token: string) {
    await this.storage.deleteSession(hashToken(token));
  }
  /** The logged-in host, or a 401. */
  async authenticate(token: string): Promise<HostAccount> {
    const host = await this.storage.hostBySession(hashToken(token));
    if (!host) throw new UnauthorizedException("Log in to continue");
    return host;
  }
  async rooms(token: string) {
    const host = await this.authenticate(token);
    return { email: host.email, rooms: await this.storage.roomsOf(host.id) };
  }
  /** The room code in its stored form, refused unless this host owns the room. */
  async ownedRoom(token: string, code: string) {
    const roomCode = code.toUpperCase();
    const host = await this.authenticate(token);
    if (!(await this.storage.ownsRoom(host.id, roomCode)))
      throw new NotFoundException("This room is not in your account");
    return roomCode;
  }
  private async startSession(host: HostAccount) {
    const token = randomBytes(32).toString("base64url");
    await this.storage.createSession(
      hashToken(token),
      host.id,
      new Date(Date.now() + sessionMs),
    );
    return { token, email: host.email };
  }
  private read(input: Credentials) {
    if (typeof input?.email !== "string" || typeof input.password !== "string")
      throw new BadRequestException("Enter your email and password");
    return {
      email: input.email.trim().toLowerCase(),
      password: input.password,
    };
  }
}
