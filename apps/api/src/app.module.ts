import { Module } from "@nestjs/common";
import { ThrottlerModule } from "@nestjs/throttler";
import { AccountsController } from "./accounts/accounts.controller";
import { AccountsService } from "./accounts/accounts.service";
import { EventsController } from "./events/events.controller";
import { EventsService } from "./events/events.service";
import { LiveController } from "./events/live.controller";
import { GamesController } from "./games/games.controller";
import { GamesService } from "./games/games.service";
import { LoginLimitStorage } from "./storage/login-limit.storage";
import { RoomsService } from "./storage/rooms.service";
import { StorageService } from "./storage/storage.service";

@Module({
  providers: [StorageService],
  exports: [StorageService],
})
class StorageModule {}

@Module({
  imports: [
    StorageModule,
    // Only signup and login are limited: 10 attempts a minute per address.
    ThrottlerModule.forRootAsync({
      imports: [StorageModule],
      inject: [StorageService],
      useFactory: (storage: StorageService) => ({
        throttlers: [{ ttl: 60_000, limit: 10 }],
        storage: new LoginLimitStorage(storage),
      }),
    }),
  ],
  controllers: [
    AccountsController,
    EventsController,
    GamesController,
    LiveController,
  ],
  providers: [RoomsService, AccountsService, EventsService, GamesService],
})
export class AppModule {}
