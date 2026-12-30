import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Post,
  Put,
  Query,
  Res,
  UseInterceptors,
} from "@nestjs/common";
import { GamesService } from "./games.service";
import { EventsService } from "../events/events.service";
import { RoomInterceptor } from "../events/room.interceptor";

@UseInterceptors(RoomInterceptor)
@Controller("games")
export class GamesController {
  constructor(
    private readonly games: GamesService,
    private readonly events: EventsService,
  ) {}
  @Get("catalog") catalog() {
    return this.games.catalog();
  }
  @Get(":code/public") publicState(@Param("code") code: string) {
    return this.games.publicStateFor(code);
  }
  @Get(":code/player") playerState(
    @Param("code") code: string,
    @Headers("x-session-token") token: string,
  ) {
    const participant = this.events.participantForToken(code, token);
    return this.games.playerState(code, participant.id);
  }
  @Get(":code/host") hostState(
    @Param("code") code: string,
    @Headers("x-host-token") token: string,
  ) {
    return this.games.hostState(code, token);
  }
  @Get(":code/content") content(@Param("code") code: string, @Headers("x-host-token") token: string, @Query("gameId") gameId: string) {
    return this.games.content(code, token, gameId);
  }
  @Post(":code/content") setContent(@Param("code") code: string, @Headers("x-host-token") token: string, @Body() body: { gameId: string; items: import("../../../../packages/game-modules/src/content").SampleItem[] }) {
    return this.games.setContent(code, token, body?.gameId, body?.items);
  }
  @Get(":code/catalog") roomCatalog(@Param("code") code: string, @Headers("x-host-token") token: string) {
    return this.games.roomCatalog(code, token);
  }
  @Put(":code/looks/:gameId") setLook(@Param("code") code: string, @Param("gameId") gameId: string, @Headers("x-host-token") token: string, @Body() body: unknown) {
    return this.games.setLook(code, token, gameId, body);
  }
  @Post(":code/teams") createTeam(@Param("code") code: string, @Headers("x-host-token") token: string, @Body() body: unknown) {
    return this.games.createTeam(code, token, body);
  }
  @Delete(":code/teams/:teamId") deleteTeam(@Param("code") code: string, @Param("teamId") teamId: string, @Headers("x-host-token") token: string) {
    return this.games.deleteTeam(code, token, teamId);
  }
  @Put(":code/teams/:teamId") updateTeam(@Param("code") code: string, @Param("teamId") teamId: string, @Headers("x-host-token") token: string, @Body() body: unknown) {
    return this.games.updateTeam(code, token, teamId, body);
  }
  @Post(":code/images") saveImage(@Param("code") code: string, @Headers("x-host-token") token: string, @Body() body: { data?: unknown }) {
    return this.games.saveImage(code, token, body?.data);
  }
  @Get(":code/images/:id") async image(
    @Param("code") code: string,
    @Param("id") id: string,
    @Res() res: { setHeader(name: string, value: string): void; send(body: Buffer): void },
  ) {
    const result = await this.games.image(code, id);
    res.setHeader("Content-Type", result.mime);
    res.setHeader("X-Content-Type-Options", "nosniff");
    // Each upload gets a new id, so a link never changes what it shows.
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.send(result.data);
  }
  @Post(":code/music/parts") saveMusicPart(@Param("code") code: string, @Headers("x-host-token") token: string, @Body() body: unknown) {
    return this.games.saveMusicPart(code, token, (body ?? {}) as Record<string, unknown>);
  }
  @Put(":code/music") setMusic(@Param("code") code: string, @Headers("x-host-token") token: string, @Body() body: unknown) {
    return this.games.setMusic(code, token, (body ?? {}) as Record<string, unknown>);
  }
  @Delete(":code/music") removeMusic(@Param("code") code: string, @Headers("x-host-token") token: string) {
    return this.games.removeMusic(code, token);
  }
  @Get(":code/music/:id/:part") async musicPart(
    @Param("code") code: string,
    @Param("id") id: string,
    @Param("part") part: string,
    @Res() res: { setHeader(name: string, value: string): void; send(body: Buffer): void },
  ) {
    const data = await this.games.musicPart(code, id, Number(part));
    res.setHeader("Content-Type", "application/octet-stream");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, max-age=86400, immutable");
    res.send(data);
  }
  @Post(":code/host-action") hostAction(@Param("code") code: string, @Headers("x-host-token") token: string, @Body() body: { action: string; payload?: unknown }) {
    return this.games.hostAction(code, token, body?.action, body?.payload);
  }
  @Post(":code/queue") enqueue(
    @Param("code") code: string,
    @Headers("x-host-token") token: string,
    @Body() body: { gameId: string },
  ) {
    return this.games.enqueue(code, token, body?.gameId);
  }
  @Put(":code/queue") reorder(
    @Param("code") code: string,
    @Headers("x-host-token") token: string,
    @Body() body: { queueIds: string[] },
  ) {
    return this.games.reorder(code, token, body?.queueIds ?? []);
  }
  @Delete(":code/queue/:queueId") dequeue(
    @Param("code") code: string,
    @Param("queueId") queueId: string,
    @Headers("x-host-token") token: string,
  ) {
    return this.games.dequeue(code, token, queueId);
  }
  @Post(":code/control") control(
    @Param("code") code: string,
    @Headers("x-host-token") token: string,
    @Body() body: { action: string },
  ) {
    return this.games.control(code, token, body?.action);
  }
  @Post(":code/selection") selection(
    @Param("code") code: string,
    @Headers("x-host-token") token: string,
    @Body() body: Parameters<GamesService["select"]>[2],
  ) {
    return this.games.select(code, token, body ?? {});
  }
  @Post(":code/score") score(
    @Param("code") code: string,
    @Headers("x-host-token") token: string,
    @Body() body: Parameters<GamesService["score"]>[2],
  ) {
    return this.games.score(code, token, body ?? { delta: 0 });
  }
  @Post(":code/prizes") prize(
    @Param("code") code: string,
    @Headers("x-host-token") token: string,
    @Body() body: Parameters<GamesService["prize"]>[2],
  ) {
    return this.games.prize(code, token, body ?? { action: "add" });
  }
  @Post(":code/player-input") playerInput(
    @Param("code") code: string,
    @Headers("x-session-token") token: string,
    @Body() body: { input: unknown },
  ) {
    const participant = this.events.participantForToken(code, token);
    return this.games.playerInput(code, participant.id, body?.input);
  }
  @Post(":code/audience-vote") audienceVote(@Param("code") code: string, @Headers("x-session-token") token: string, @Body() body: { choice: string }) {
    const participant = this.events.participantForToken(code, token);
    return this.games.audienceVote(code, participant.id, body?.choice);
  }
}
