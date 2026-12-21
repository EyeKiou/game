import { Module } from "@nestjs/common";
import { ThrottlerModule } from "@nestjs/throttler";
import { AccountsController } from "./accounts/accounts.controller";
import { AccountsService } from "./accounts/accounts.service";
import { EventsController } from "./events/events.controller";
import { EventsService } from "./events/events.service";
import { RealtimeGateway } from "./realtime/realtime.gateway";
import { GamesController } from "./games/games.controller";
import { GamesService } from "./games/games.service";
import { StorageService } from "./storage/storage.service";

@Module({
  // Only signup and login are limited: 10 attempts a minute per address.
  imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 10 }])],
  controllers: [AccountsController, EventsController, GamesController],
  providers: [
    StorageService,
    AccountsService,
    EventsService,
    RealtimeGateway,
    GamesService,
  ],
})
export class AppModule {}
