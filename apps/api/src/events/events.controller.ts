import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Post,
  Res,
  UseInterceptors,
} from "@nestjs/common";
import { EventsService } from "./events.service";
import { RoomInterceptor } from "./room.interceptor";
import { RoomsService } from "../storage/rooms.service";
import { AccountsService } from "../accounts/accounts.service";

@UseInterceptors(RoomInterceptor)
@Controller("events")
export class EventsController {
  constructor(
    private readonly events: EventsService,
    private readonly accounts: AccountsService,
    private readonly rooms: RoomsService,
  ) {}
  @Post() async create(
    @Headers("x-account-token") token: string,
    @Body() body: { title: string },
  ) {
    const host = await this.accounts.authenticate(token);
    return this.events.create(body?.title, host.id);
  }
  @Get(":code") snapshot(@Param("code") code: string) {
    return this.events.publicSnapshot(code);
  }
  @Get(":code/host") hostSnapshot(
    @Param("code") code: string,
    @Headers("x-host-token") token: string,
  ) {
    this.events.authorize(code, token);
    return this.events.snapshot(code);
  }
  @Post(":code/join") join(
    @Param("code") code: string,
    @Body() body: Parameters<EventsService["join"]>[1],
  ) {
    this.rooms.scope(code).screensOnly = true;
    return this.events.join(code, body);
  }
  @Post(":code/reconnect") reconnect(
    @Param("code") code: string,
    @Body() body: { token: string },
  ) {
    const participant = this.events.participantForToken(code, body?.token);
    this.events.setConnected(code, participant.id);
    this.rooms.scope(code).screensOnly = true;
    return { participant };
  }
  /** Phones report in while the page is open. */
  @Get(":code/here") async here(
    @Param("code") code: string,
    @Headers("x-session-token") token: string,
  ) {
    const { id, connected } = this.events.participantForToken(code, token);
    if (connected) await this.rooms.touch(code, id);
    return { connected };
  }
  /** Sent as the page closes, so the host does not pick someone who left. */
  @Post(":code/leave") leave(
    @Param("code") code: string,
    @Headers("x-session-token") token: string,
  ) {
    this.events.disconnect(code, this.events.participantForToken(code, token).id);
    this.rooms.scope(code).screensOnly = true;
    return { ok: true };
  }
  @Post(":code/profile") updateProfile(
    @Param("code") code: string,
    @Headers("x-session-token") token: string,
    @Body() body: Parameters<EventsService["updateProfile"]>[2],
  ) {
    const participant = this.events.updateProfile(code, token ?? "", body);
    this.rooms.scope(code).screensOnly = true;
    return { participant };
  }
  @Get(":code/participants/:id/photo") async photo(
    @Param("code") code: string,
    @Param("id") id: string,
    @Res()
    res: {
      setHeader(name: string, value: string): void;
      send(body: Buffer): void;
    },
  ) {
    const result = await this.events.photo(code, id);
    res.setHeader("Content-Type", result.mime);
    res.setHeader("Cache-Control", "private, max-age=3600");
    res.send(result.data);
  }
  @Post(":code/participants/:id/:action") moderate(
    @Param("code") code: string,
    @Param("id") id: string,
    @Param("action") action: string,
    @Headers("x-host-token") token: string,
    @Body() body: { value?: string },
  ) {
    return this.events.moderate(code, token, id, action, body?.value);
  }
  @Post(":code/qr/toggle") qr(
    @Param("code") code: string,
    @Headers("x-host-token") token: string,
  ) {
    const visible = this.events.toggleQr(code, token);
    return { visible };
  }
  @Delete(":code/photos") purgePhotos(
    @Param("code") code: string,
    @Headers("x-host-token") token: string,
  ) {
    this.events.purgePhotos(code, token);
    return { ok: true };
  }
}
