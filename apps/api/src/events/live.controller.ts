import {
  Controller,
  Get,
  Headers,
  Param,
  UseInterceptors,
} from "@nestjs/common";
import type { HostLive, PlayerLive, TvLive } from "@gameon/types";
import { GamesService } from "../games/games.service";
import { RoomsService } from "../storage/rooms.service";
import { EventsService } from "./events.service";
import { RoomInterceptor } from "./room.interceptor";

/** Everything one screen shows, in one request. `?v=` names the version it has heard of. */
@UseInterceptors(RoomInterceptor)
@Controller("live")
export class LiveController {
  constructor(
    private readonly rooms: RoomsService,
    private readonly events: EventsService,
    private readonly games: GamesService,
  ) {}
  @Get(":code/tv") tv(@Param("code") code: string): TvLive {
    return {
      ...this.stamp(code),
      snapshot: this.events.publicSnapshot(code),
      game: this.games.publicStateFor(code),
    };
  }
  @Get(":code/host") host(
    @Param("code") code: string,
    @Headers("x-host-token") token: string,
  ): HostLive {
    const game = this.games.hostState(code, token);
    return { ...this.stamp(code), snapshot: this.events.snapshot(code), game };
  }
  @Get(":code/player") player(
    @Param("code") code: string,
    @Headers("x-session-token") token: string,
  ): PlayerLive {
    const participant = this.events.playerSession(code, token);
    return {
      ...this.stamp(code),
      title: this.rooms.scope(code).event.title,
      participant,
      game: this.games.playerState(code, participant.id) ?? null,
    };
  }
  private stamp(code: string) {
    return {
      version: this.rooms.scope(code).version,
      dueInMs: this.rooms.dueIn(code),
    };
  }
}
