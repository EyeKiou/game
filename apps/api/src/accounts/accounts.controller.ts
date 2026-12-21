import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common";
import { ThrottlerGuard } from "@nestjs/throttler";
import { EventsService } from "../events/events.service";
import { GamesService } from "../games/games.service";
import { RealtimeGateway } from "../realtime/realtime.gateway";
import { AccountsService, type Credentials } from "./accounts.service";

@Controller("accounts")
export class AccountsController {
  constructor(
    private readonly accounts: AccountsService,
    private readonly events: EventsService,
    private readonly games: GamesService,
    private readonly realtime: RealtimeGateway,
  ) {}
  @UseGuards(ThrottlerGuard)
  @Post("signup")
  signup(@Body() body: Credentials) {
    return this.accounts.signup(body);
  }
  @UseGuards(ThrottlerGuard)
  @HttpCode(200)
  @Post("login")
  login(@Body() body: Credentials) {
    return this.accounts.login(body);
  }
  @HttpCode(200)
  @Post("logout")
  async logout(@Headers("x-account-token") token: string) {
    await this.accounts.logout(token);
    return { ok: true };
  }
  @Get("rooms") rooms(@Headers("x-account-token") token: string) {
    return this.accounts.rooms(token);
  }
  /** Gives the owner the host token, so any device they log in on can run the show. */
  @Get("rooms/:code") async room(
    @Param("code") code: string,
    @Headers("x-account-token") token: string,
  ) {
    const roomCode = await this.accounts.ownedRoom(token, code);
    return { hostToken: await this.events.hostToken(roomCode) };
  }
  @Delete("rooms/:code") async deleteRoom(
    @Param("code") code: string,
    @Headers("x-account-token") token: string,
  ) {
    const roomCode = await this.accounts.ownedRoom(token, code);
    await this.events.remove(roomCode);
    this.games.remove(roomCode);
    this.realtime.closeRoom(roomCode);
    return { ok: true };
  }
}
