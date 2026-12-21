import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Post,
  Res,
  UseGuards,
} from "@nestjs/common";
import { EventsService } from "./events.service";
import { OpenRoomGuard } from "./open-room.guard";
import { RealtimeGateway } from "../realtime/realtime.gateway";
import { AccountsService } from "../accounts/accounts.service";
import { GamesService } from "../games/games.service";

@UseGuards(OpenRoomGuard)
@Controller("events")
export class EventsController {
  constructor(
    private readonly events: EventsService,
    private readonly realtime: RealtimeGateway,
    private readonly games: GamesService,
    private readonly accounts: AccountsService,
  ) {}
  @Post() async create(
    @Headers("x-account-token") token: string,
    @Body() body: { title: string },
  ) {
    const host = await this.accounts.authenticate(token);
    const event = await this.events.create(body?.title, host.id);
    this.games.initialize(event.roomCode);
    return event;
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
    const result = this.events.join(code, body);
    this.realtime.broadcast(code);
    this.games.refresh(code);
    return result;
  }
  @Post(":code/reconnect") reconnect(
    @Param("code") code: string,
    @Body() body: { token: string },
  ) {
    const participant = this.events.participantForToken(code, body?.token);
    this.events.setConnected(code, participant.id, true);
    this.realtime.broadcast(code);
    this.games.refresh(code);
    return { participant };
  }
  @Post(":code/profile") updateProfile(
    @Param("code") code: string,
    @Headers("x-session-token") token: string,
    @Body() body: Parameters<EventsService["updateProfile"]>[2],
  ) {
    const participant = this.events.updateProfile(code, token ?? "", body);
    this.realtime.broadcast(code);
    this.games.refresh(code);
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
    const result = this.events.moderate(code, token, id, action, body?.value);
    if (result.status === "KICKED" || result.status === "REJECTED")
      this.realtime.disconnectParticipant(code, id, result.status);
    this.realtime.broadcast(code);
    this.games.refresh(code);
    return result;
  }
  @Post(":code/qr/toggle") qr(
    @Param("code") code: string,
    @Headers("x-host-token") token: string,
  ) {
    const visible = this.events.toggleQr(code, token);
    this.realtime.broadcast(code);
    return { visible };
  }
  @Delete(":code/photos") purgePhotos(
    @Param("code") code: string,
    @Headers("x-host-token") token: string,
  ) {
    this.events.purgePhotos(code, token);
    this.realtime.broadcast(code);
    return { ok: true };
  }
}
