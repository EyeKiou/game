import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common";
import { randomInt, randomUUID } from "node:crypto";
import type {
  GameHostState,
  GameModuleMetadata,
  GamePlayerState,
  GamePublicState,
  GameState,
  Participant,
  QueuedGame,
  RoomMusic,
  RoundResult,
  SelectionMode,
} from "@gameon/types";
import type { GameAction, GameContext, GameModule } from "@gameon/game-sdk";
import {
  gameModules,
  type ChallengeState,
} from "../../../../packages/game-modules/src";
import { gameContent, openedGift, pendingBox, WORD_POINTS, wordSide, type SampleItem } from "../../../../packages/game-modules/src";
import { EventsService } from "../events/events.service";
import { type RoomScope, RoomsService } from "../storage/rooms.service";
import { StorageService } from "../storage/storage.service";
import { applyLook, type GameLook, parseLook } from "./gameLooks";
import { decodeImage, imageKey, imagePath, isImageId, validImage } from "./questionImages";
import { changeMusic, isAudio, isPart, musicKey, validPart } from "./roomMusic";

import {
  applyTeamEdit,
  createTeam,
  parseTeamEdit,
  removeTeam,
  restoreTeamScores,
  type Team,
} from "./teams";
type Prize = {
  id: string;
  name: string;
  bonusPoints: number;
  awardedTo?: string;
};
export type EngineRoom = {
  state: GameState;
  queue: QueuedGame[];
  currentGame: QueuedGame | null;
  timer: { endsAt: string | null; remainingMs: number; paused: boolean };
  selectedIds: string[];
  selectionMode: SelectionMode;
  selectionCount: number;
  teams: Team[];
  prizes: Prize[];
  leaderboardVisible: boolean;
  audienceVotingEnabled: boolean;
  cue: string | null;
  spotlight: { active: boolean; candidateIds: string[]; winnerIds: string[] };
  privateState: Record<string, unknown>;
  moduleState: ChallengeState;
  contentOverrides: Record<string, SampleItem[]>;
  /** Names, descriptions and covers the host changed, per game id. */
  gameLooks: Record<string, GameLook>;
  audienceRevealed: boolean;
  audienceVotes: Record<string, string>;
  /** Set when the current prompt was answered correctly: the game moves to the next prompt at `at`. */
  advance: { at: number; queueId: string; index: number } | null;
  results: RoundResult[];
  music?: RoomMusic;
  undo: Array<{
    /** How many results there were, so undoing a win also takes back its result. */
    resultCount?: number;
    participants: Array<{
      id: string;
      employeeScore: number;
      audienceScore: number;
      competitionStatus: Participant["competitionStatus"];
    }>;
    teams: Team[];
  }>;
};
const modules = gameModules;
const initialised = new WeakSet<object>();

@Injectable()
export class GamesService {
  constructor(
    private readonly events: EventsService,
    private readonly rooms: RoomsService,
    private readonly storage: StorageService,
  ) {
    rooms.useTimers({
      dueAt: (scope) => this.dueAt(scope),
      run: (code) => this.tick(code),
    });
  }
  catalog() {
    return modules.map((module) => this.metadata(module));
  }
  /** The catalog as this room shows it, with the host's names and covers. */
  roomCatalog(code: string, token: string) {
    this.events.authorize(code, token);
    const r = this.room(code);
    return modules.map((module) => this.metadata(module, r));
  }
  /** Renames or re-covers a game for this room; blank fields go back to the original. */
  setLook(code: string, token: string, gameId: string, input: unknown) {
    const room = this.events.authorize(code, token);
    const module = modules.find((m) => m.id === gameId);
    if (!module) throw new NotFoundException("Game module not found");
    let look: GameLook | undefined;
    try {
      look = parseLook(input, room.roomCode);
    } catch (e) {
      throw new BadRequestException((e as Error).message);
    }
    const r = this.room(code);
    if (look) r.gameLooks[gameId] = look;
    else delete r.gameLooks[gameId];
    // Games already in the playlist or on stage show the change at once.
    r.queue = r.queue.map((q) => (q.id === gameId ? applyLook(q, module, look) : q));
    if (r.currentGame?.id === gameId) r.currentGame = applyLook(r.currentGame, module, look);
    this.changed(code);
    return this.metadata(module, r);
  }
  content(code: string, token: string, gameId: string) {
    this.events.authorize(code, token);
    const r = this.room(code);
    return r.contentOverrides[gameId] ?? gameContent[gameId] ?? [];
  }
  setContent(code: string, token: string, gameId: string, items: SampleItem[]) {
    this.events.authorize(code, token);
    if (!modules.some(m => m.id === gameId)) throw new NotFoundException("Game module not found");
    if (!Array.isArray(items) || items.length < 1 || items.length > 100) throw new BadRequestException("Provide 1 to 100 content items");
    const valid = items.every(item => item && typeof item.prompt?.en === "string" && typeof item.prompt?.el === "string" && item.prompt.en.length <= 500 && item.prompt.el.length <= 500);
    if (!valid) throw new BadRequestException("Every item needs English and Greek prompt text");
    const r = this.room(code); r.contentOverrides[gameId] = items;
    if (r.currentGame?.id === gameId) r.moduleState = this.module(r)!.onStart(this.module(r)!.createInitialState(), this.context(code, r));
    return this.changed(code);
  }
  /** Stores a picture for a question or answer and returns the link to put in the content. */
  saveImage(code: string, token: string, data: unknown) {
    const room = this.events.authorize(code, token);
    const image = validImage(data);
    if (!image) throw new BadRequestException("Picture must be a PNG, JPEG or WebP under 375 KB");
    const id = randomUUID();
    this.rooms.scope(code).photos.set(imageKey(id), image);
    return { url: imagePath(room.roomCode, id) };
  }
  async image(code: string, id: string) {
    if (!isImageId(id)) throw new NotFoundException();
    const stored = await this.storage.photo(code, imageKey(id));
    if (!stored) throw new NotFoundException();
    return decodeImage(stored);
  }
  /** One piece of the host's song. The first one gets the id that the others repeat. */
  saveMusicPart(code: string, token: string, input: Record<string, unknown>) {
    this.events.authorize(code, token);
    const { id = randomUUID(), part, data } = input;
    if (!isImageId(id) || !isPart(part) || !validPart(data))
      throw new BadRequestException("That song could not be saved. Use an audio file under 10 MB");
    const scope = this.rooms.scope(code);
    scope.photos.set(musicKey(id, part), data);
    scope.screensOnly = true;
    return { id };
  }
  /** Puts an uploaded song on the TV, or changes how the current one plays. */
  setMusic(code: string, token: string, input: Record<string, unknown>) {
    this.events.authorize(code, token);
    const r = this.room(code);
    if (input.id !== undefined) {
      const { id, name, type, parts } = input;
      if (!isImageId(id) || !isPart(Number(parts) - 1) || !isAudio(type))
        throw new BadRequestException("Choose an audio file");
      if (r.music && r.music.id !== id) this.dropMusic(code, r);
      r.music = {
        id, type, parts: Number(parts), name: String(name ?? "").trim().slice(0, 100) || "Room music",
        playing: true, volume: r.music?.volume ?? 0.5, duringGames: r.music?.duringGames ?? false,
      };
    } else {
      if (!r.music) throw new BadRequestException("Upload a song first");
      r.music = changeMusic(r.music, input);
    }
    return this.musicChanged(code);
  }
  removeMusic(code: string, token: string) {
    this.events.authorize(code, token);
    const r = this.room(code);
    this.dropMusic(code, r);
    r.music = undefined;
    return this.musicChanged(code);
  }
  async musicPart(code: string, id: string, part: number) {
    if (!isImageId(id) || !isPart(part)) throw new NotFoundException();
    const stored = await this.storage.photo(code, musicKey(id, part));
    if (!stored) throw new NotFoundException();
    return Buffer.from(stored, "base64");
  }
  private dropMusic(code: string, r: EngineRoom) {
    if (!r.music) return;
    for (let part = 0; part < r.music.parts; part++)
      this.rooms.scope(code).photos.set(musicKey(r.music.id, part), null);
  }
  /** Phones play no music, so only the TV and the host hear about it. */
  private musicChanged(code: string) {
    this.changed(code);
    this.rooms.scope(code).screensOnly = true;
    return { saved: true };
  }
  hostState(code: string, token: string): GameHostState {
    this.events.authorize(code, token);
    return this.buildHostState(code);
  }
  publicStateFor(code: string) {
    return this.publicState(code);
  }
  playerState(code: string, participantId: string) {
    return this.playerStates(code).find((p) => p.id === participantId)?.state;
  }
  hostAction(code: string, token: string, type: string, payload: unknown) {
    this.events.authorize(code, token);
    const r = this.room(code), module = this.module(r);
    if (!module) throw new BadRequestException("No game module is active");
    const data = (payload ?? {}) as { boxId?: string };
    if (type === "reveal-box") {
      const boxId = data.boxId ?? pendingBox(r.moduleState);
      if (!boxId) throw new BadRequestException("Choose a box before revealing it");
      payload = { ...data, boxId };
    }
    if (type === "next-player") {
      if (pendingBox(r.moduleState)) throw new BadRequestException("Open the chosen box first");
      const participantIds = this.fairOrder(this.eligible(code)).map((p) => p.id);
      if (!participantIds.length) throw new BadRequestException("Nobody is here to pick a box");
      payload = { ...data, participantIds };
    }
    const turnAction = ["correct-word", "skip-word", "next-turn", "reveal-box", "next-player"].includes(type);
    if (turnAction && r.state !== "ROUND_ACTIVE")
      throw new BadRequestException("The round is over");
    const before = r.moduleState;
    r.moduleState = module.onHostAction(before, { type, payload }, this.context(code, r));
    // A second tap on the same button changes nothing, so it must not score or restart the clock.
    if (turnAction && r.moduleState !== before) {
      if (type === "correct-word") this.rewardWord(code, r, before);
      if (type === "next-turn") this.startTimer(r);
      if (type === "reveal-box") this.rewardGift(code, r);
      if (type === "next-player") {
        r.selectedIds = r.moduleState.selectedIds;
        const id = r.selectedIds[0]!;
        // The host's own picks were counted when the round started.
        if (!before.gifts?.waiting.includes(id)) {
          const p = this.events.competitionParticipants(code).find((x) => x.id === id);
          if (p) this.events.updateCompetitionParticipant(code, id, { timesSelected: p.timesSelected + 1 });
        }
      }
    }
    if (["knock-out", "back-in", "goal", "name-winner"].includes(type)) {
      if (r.moduleState === before)
        throw new BadRequestException("That player or team is not in play");
      if (type === "knock-out") r.cue = `out:${Date.now()}`;
      if (type === "goal" && Number((payload as { delta?: number })?.delta ?? 1) > 0) r.cue = `${module.scoreCue ?? "goal"}:${Date.now()}`;
      this.rewardWinners(code, r, module.winners?.(r.moduleState) ?? []);
    }
    if (type === "next-prompt" || type === "next-image" || type === "next-stage") {
      r.advance = null;
      // A new prompt after time is up has to reopen the round, or nobody can answer it.
      if (r.state === "ROUND_REVIEW" || r.state === "SCORE_UPDATE")
        r.state = "ROUND_ACTIVE";
      this.startTimer(r);
    }
    this.checkSolved(code, r);
    return this.changed(code);
  }
  audienceVote(code: string, participantId: string, choice: string) {
    const r = this.room(code);
    if (!r.audienceVotingEnabled) throw new BadRequestException("Audience voting is closed");
    const cleanChoice = String(choice ?? "").trim().slice(0, 100);
    if (!cleanChoice) throw new BadRequestException("Choose a poll response");
    const firstVote = !(participantId in r.audienceVotes);
    r.audienceVotes[participantId] = cleanChoice;
    if (firstVote) {
      const p = this.events.competitionParticipants(code).find(x => x.id === participantId);
      if (p) this.events.updateCompetitionParticipant(code, p.id, { audienceScore: p.audienceScore + 1 });
    }
    this.changed(code);
    this.rooms.scope(code).screensOnly = true;
    return { accepted: true };
  }
  enqueue(code: string, token: string, gameId: string) {
    this.events.authorize(code, token);
    const meta = modules.find((m) => m.id === gameId);
    if (!meta) throw new NotFoundException("Game module not found");
    const room = this.room(code);
    room.queue.push({ ...this.metadata(meta, room), queueId: randomUUID() });
    const defaults: Partial<Record<string, SelectionMode>> = {
      "fastest-finger": "ALL_EMPLOYEES", "picture-duel": "DUEL", "who-is-it": "ALL_EMPLOYEES", "spin-and-solve": "ALL_EMPLOYEES",
      "describe-the-word": "TEAMS", "find-it-first": "MULTI", "cup-tower": "MULTI",
      "balloon-burst": "MULTI", "balloon-battle": "MULTI", "cup-balance-battle": "MULTI", "toilet-paper-race": "MULTI", "ping-pong-football": "DUEL",
      "plate-wind": "MULTI", "waist-pendulum": "MULTI", "shake-the-box": "MULTI", "candy-cane-fishing": "MULTI", "elephant-bowling": "MULTI", "bottle-flip": "MULTI",
      "comeback-challenge": "ALL_EMPLOYEES", "mystery-gifts": "SINGLE", "grand-final": "DUEL",
    };
    room.selectionMode = defaults[gameId] ?? "SINGLE";
    room.selectionCount = gameId === "cup-tower" ? 2 : gameId === "grand-final" ? 2 : 3;
    return this.changed(code);
  }
  reorder(code: string, token: string, ids: string[]) {
    this.events.authorize(code, token);
    const r = this.room(code);
    if (
      ids.length !== r.queue.length ||
      new Set(ids).size !== ids.length ||
      ids.some((id) => !r.queue.some((g) => g.queueId === id))
    )
      throw new BadRequestException("Queue order is invalid");
    r.queue = ids.map((id) => r.queue.find((g) => g.queueId === id)!);
    return this.changed(code);
  }
  dequeue(code: string, token: string, queueId: string) {
    this.events.authorize(code, token);
    const r = this.room(code);
    // Removing the game being played moves the show on, like skipping it.
    if (r.currentGame?.queueId === queueId) this.skipCurrent(code, r);
    else r.queue = r.queue.filter((g) => g.queueId !== queueId);
    return this.changed(code);
  }
  control(code: string, token: string, action: string) {
    this.events.authorize(code, token);
    const r = this.room(code);
    if (["start", "next-step", "next", "skip", "end", "play-again"].includes(action)) r.advance = null;
    if (action === "start") {
      if (r.state !== "LOBBY")
        throw new BadRequestException("Return to the lobby before starting");
      if (!r.queue.length)
        throw new BadRequestException("Add a game to the playlist first");
      r.currentGame = r.queue[0]!;
      r.state = "GAME_INTRO";
      this.beginModule(code, r);
    } else if (action === "pause") {
      if (r.state !== "ROUND_ACTIVE" || r.timer.paused || !r.timer.endsAt)
        throw new BadRequestException("No active timer to pause");
      r.timer.remainingMs = Math.max(
        0,
        Date.parse(r.timer.endsAt ?? "") - Date.now(),
      );
      r.timer.endsAt = null;
      r.timer.paused = true;
      r.cue = `pause:${Date.now()}`;
    } else if (action === "resume") {
      if (!r.timer.paused) throw new BadRequestException("Timer is not paused");
      r.timer.endsAt = new Date(Date.now() + r.timer.remainingMs).toISOString();
      r.timer.paused = false;
      r.cue = `resume:${Date.now()}`;
    } else if (action === "next-step" || action === "next") {
      if (r.state === "CONTESTANT_SELECTION")
        throw new BadRequestException(
          "Confirm the contestant selection before starting the round",
        );
      const wasPlaying = r.state === "ROUND_ACTIVE";
      this.nextStep(code, r);
      // The host ending a round early gets the same gong as a round that runs to the end.
      if (wasPlaying) r.cue = `round-end:${Date.now()}`;
    } else if (action === "play-again") {
      this.playAgain(code, token, r);
    } else if (action === "skip") {
      if (!r.queue.length)
        throw new BadRequestException("The playlist is empty");
      this.skipCurrent(code, r);
      r.cue = `skip:${Date.now()}`;
    } else if (action === "end") {
      r.cue = `stop:${Date.now()}`;
      r.state = "LOBBY";
      r.currentGame = null;
      r.timer = { endsAt: null, remainingMs: 0, paused: false };
      r.spotlight.active = false;
      r.selectedIds = [];
    } else if (action === "toggle-leaderboard")
      r.leaderboardVisible = !r.leaderboardVisible;
    else if (action === "toggle-voting") {
      r.audienceVotingEnabled = !r.audienceVotingEnabled;
      if (r.audienceVotingEnabled) { r.audienceRevealed = false; r.audienceVotes = {}; }
    } else if (action === "reveal-votes") r.audienceRevealed = true;
    else if (action.startsWith("cue:"))
      r.cue = `${action.slice(4)}:${Date.now()}`;
    else throw new BadRequestException("Unknown game control");
    return this.changed(code);
  }
  select(
    code: string,
    token: string,
    input: {
      mode?: SelectionMode;
      count?: number;
      teams?: number;
      language?: "en" | "el";
      manualIds?: string[];
      action?: "reroll" | "confirm";
    },
  ) {
    this.events.authorize(code, token);
    const r = this.room(code);
    if (input.action === "confirm") {
      if (r.state !== "CONTESTANT_SELECTION" || !r.selectedIds.length)
        throw new BadRequestException("Select contestants first");
      const teams = r.selectionMode === "TEAMS" ? r.teams.filter((t) => t.participantIds.length) : [];
      if (r.currentGame?.id === "describe-the-word" && teams.some((t) => t.participantIds.length < 2))
        throw new BadRequestException("Every team needs at least two players: one describes and the others guess. With fewer people, choose Several players instead.");
      for (const id of r.selectedIds) {
        const p = this.events
          .competitionParticipants(code)
          .find((x) => x.id === id);
        if (p)
          this.events.updateCompetitionParticipant(code, id, {
            timesSelected: p.timesSelected + 1,
          });
      }
      this.applyModuleHostAction(code, r, { type: "selection-confirmed", payload: { participantIds: r.selectedIds, sideIds: r.selectionMode === "TEAMS" ? r.teams.map((t) => t.id) : r.selectedIds, sides: teams.map((t) => ({ id: t.id, name: t.name, memberIds: t.participantIds })) } });
      // One player picks at a time, so the TV shows only that one.
      if (r.currentGame?.id === "mystery-gifts") r.selectedIds = r.moduleState.selectedIds;
      r.spotlight.active = false;
      r.state = "ROUND_ACTIVE";
      this.startTimer(r);
      return this.changed(code);
    }
    if (r.state !== "GAME_INTRO" && r.state !== "CONTESTANT_SELECTION")
      throw new BadRequestException("Contestant selection is not active");
    r.state = "CONTESTANT_SELECTION";
    if (input.mode) r.selectionMode = input.mode;
    if (input.count)
      r.selectionCount = Math.max(1, Math.min(20, Math.floor(input.count)));
    const comeback = r.currentGame?.id === "comeback-challenge";
    let candidates = this.eligible(code, comeback ? "ELIMINATED" : "ACTIVE");
    if (r.currentGame?.languageCompatibility === "same_language_only") {
      const preferred =
        input.language ?? this.leastSelectedLanguage(candidates);
      candidates = candidates.filter((p) => p.language === preferred);
    }
    // A football table has two goals, so two teams.
    const mostTeams = r.currentGame?.id === "ping-pong-football" ? 2 : candidates.length;
    const teamCount = Math.max(2, Math.min(mostTeams, input.teams ?? 2));
    let count =
      r.selectionMode === "SINGLE"
        ? 1
        : r.selectionMode === "DUEL"
          ? 2
          : r.selectionMode === "ALL_EMPLOYEES" || r.selectionMode === "TEAMS"
            ? candidates.length
            : r.selectionCount;
    if (input.manualIds) {
      const chosen = input.manualIds
        .map((id) => candidates.find((p) => p.id === id))
        .filter((p): p is Participant => !!p);
      if (chosen.length !== input.manualIds.length)
        throw new BadRequestException(
          "Manual selection includes an ineligible player",
        );
      candidates = this.fairOrder(chosen);
      count = chosen.length;
    } else if (r.currentGame?.id === "grand-final") candidates = [...candidates].sort((a,b) => b.employeeScore - a.employeeScore);
    else candidates = this.fairOrder(candidates);
    const maxPlayers = r.currentGame?.maxPlayers ?? candidates.length;
    const selected = candidates.slice(
      0,
      Math.min(candidates.length, count, maxPlayers),
    );
    if (selected.length < (r.currentGame?.minPlayers ?? 1))
      throw new BadRequestException(
        "This game needs more eligible contestants",
      );
    if (r.selectionMode === "TEAMS" && selected.length < 2)
      throw new BadRequestException(
        "At least two eligible employees are required to create teams",
      );
    r.selectedIds = selected.map((p) => p.id);
    r.spotlight = {
      active: true,
      candidateIds: candidates.map((p) => p.id),
      winnerIds: r.selectedIds,
    };
    if (r.selectionMode === "TEAMS")
      r.teams = this.assignTeams(code, selected, teamCount);
    return this.changed(code);
  }
  /** Renames a team, changes its picture or its members. */
  updateTeam(code: string, token: string, teamId: string, input: unknown) {
    const room = this.events.authorize(code, token);
    const r = this.room(code);
    return this.changeTeams(code, r, () =>
      applyTeamEdit(r.teams, teamId, parseTeamEdit(input, room.roomCode, this.teamEligible(code))),
    );
  }
  /** Adds a team by hand, optionally with a name, picture and members. */
  createTeam(code: string, token: string, input: unknown) {
    const room = this.events.authorize(code, token);
    const r = this.room(code);
    return this.changeTeams(code, r, () =>
      createTeam(r.teams, randomUUID(), parseTeamEdit(input ?? {}, room.roomCode, this.teamEligible(code))),
    );
  }
  deleteTeam(code: string, token: string, teamId: string) {
    this.events.authorize(code, token);
    const r = this.room(code);
    return this.changeTeams(code, r, () => removeTeam(r.teams, teamId));
  }
  /** Approved players: the only people who can be on a team. */
  private teamEligible(code: string) {
    return new Set(
      this.events
        .competitionParticipants(code)
        .filter((p) => p.status === "APPROVED" && p.category === "EMPLOYEE")
        .map((p) => p.id),
    );
  }
  private changeTeams(
    code: string,
    r: EngineRoom,
    change: () => { teams: Team[]; moved: Map<string, string | undefined> },
  ) {
    let result: ReturnType<typeof change>;
    try {
      result = change();
    } catch (e) {
      const message = (e as Error).message;
      if (message === "Team not found") throw new NotFoundException(message);
      throw new BadRequestException(message);
    }
    r.teams = result.teams;
    for (const [id, team] of result.moved)
      this.events.updateCompetitionParticipant(code, id, { teamId: team });
    // In a team game the contestants are the team members, so they move together.
    if (r.selectionMode === "TEAMS" && r.selectedIds.length) {
      r.selectedIds = r.teams.flatMap((t) => t.participantIds);
      if (r.spotlight.active) r.spotlight.winnerIds = r.selectedIds;
    }
    return this.changed(code);
  }
  score(
    code: string,
    token: string,
    input: {
      participantId?: string;
      teamId?: string;
      delta: number;
      correct?: boolean;
      timeMs?: number;
      maxPoints?: number;
      field?: "employeeScore" | "audienceScore";
      action?:
        | "eliminate"
        | "reinstate"
        | "finalist"
        | "correct"
        | "incorrect"
        | "auto"
        | "undo";
    },
  ) {
    this.events.authorize(code, token);
    const r = this.room(code);
    if (input.action === "undo") {
      const prev = r.undo.pop();
      if (!prev) throw new BadRequestException("Nothing to undo");
      for (const p of prev.participants)
        this.events.updateCompetitionParticipant(code, p.id, p);
      r.teams = restoreTeamScores(r.teams, prev.teams);
      if (prev.resultCount !== undefined) r.results = r.results.slice(0, prev.resultCount);
      return this.changed(code);
    }
    const people = this.events.competitionParticipants(code);
    this.rememberScores(code, r);
    if (input.participantId) {
      const p = people.find((x) => x.id === input.participantId);
      if (!p) throw new NotFoundException("Participant not found");
      if (input.action === "eliminate")
        this.events.updateCompetitionParticipant(code, p.id, {
          competitionStatus: "ELIMINATED",
        });
      else if (input.action === "reinstate")
        this.events.updateCompetitionParticipant(code, p.id, {
          competitionStatus: "ACTIVE",
        });
      else if (input.action === "finalist")
        this.events.updateCompetitionParticipant(code, p.id, {
          competitionStatus: "FINALIST",
        });
      else {
        const field = input.field ?? "employeeScore";
        const durationMs = (r.currentGame?.defaultDurationSec || 30) * 1000;
        const autoPoints =
          input.action === "auto" && input.correct
            ? Math.round(
                (input.maxPoints ?? 100) *
                  Math.max(
                    0,
                    Math.min(
                      1,
                      1 - Math.max(0, input.timeMs ?? 0) / durationMs,
                    ),
                  ),
              )
            : 0;
        const delta =
          input.action === "correct"
            ? input.delta || 100
            : input.action === "auto"
              ? autoPoints
              : Math.trunc(Number(input.delta) || 0);
        this.events.updateCompetitionParticipant(code, p.id, {
          [field]: Math.max(0, p[field] + delta),
        });
      }
      if (
        input.action === "correct" ||
        input.action === "incorrect" ||
        (input.action === "auto" && input.correct)
      )
        this.applyModuleHostAction(code, r, {
          type: "adjudicate",
          payload: { participantId: p.id, correct: input.action !== "incorrect" },
        });
      this.checkSolved(code, r);
    } else if (input.teamId) {
      const team = r.teams.find((t) => t.id === input.teamId);
      if (!team) throw new NotFoundException("Team not found");
      team.score = Math.max(
        0,
        team.score + Math.trunc(Number(input.delta) || 0),
      );
    } else throw new BadRequestException("Choose a player or team");
    return this.changed(code);
  }
  /** Saves everyone's scores so the host can undo the change that follows. */
  private rememberScores(code: string, r: EngineRoom) {
    r.undo.push({
      resultCount: r.results.length,
      participants: this.events.competitionParticipants(code).map(
        ({ id, employeeScore, audienceScore, competitionStatus }) => ({
          id,
          employeeScore,
          audienceScore,
          competitionStatus,
        }),
      ),
      teams: r.teams.map((t) => ({
        ...t,
        participantIds: [...t.participantIds],
      })),
    });
    if (r.undo.length > 40) r.undo.shift();
  }
  /** Same reward as the host's "Correct +100". Every member of a winning team gets it, and so does the team. */
  private rewardWinners(code: string, r: EngineRoom, winnerIds: string[]) {
    if (!winnerIds.length) return;
    this.rememberScores(code, r);
    const teams = r.teams.filter((t) => winnerIds.includes(t.id));
    for (const team of teams) team.score += 100;
    const ids = new Set([...winnerIds, ...teams.flatMap((t) => t.participantIds)]);
    for (const p of this.events.competitionParticipants(code))
      if (ids.has(p.id))
        this.events.updateCompetitionParticipant(code, p.id, { employeeScore: p.employeeScore + 100 });
    this.recordResult(code, r, ids);
  }
  /** Every member of the team that guessed scores, so the word counts towards the podium. */
  private rewardWord(code: string, r: EngineRoom, before: ChallengeState) {
    const side = wordSide(before);
    if (!side) return;
    this.rememberScores(code, r);
    const team = r.teams.find((t) => t.id === side.id);
    if (team) team.score += WORD_POINTS;
    const members = team?.participantIds ?? side.memberIds;
    for (const p of this.events.competitionParticipants(code))
      if (members.includes(p.id))
        this.events.updateCompetitionParticipant(code, p.id, { employeeScore: p.employeeScore + WORD_POINTS });
    r.cue = `correct:${Date.now()}`;
  }
  /** Gives the points in the opened box, if any, and keeps who won what. */
  private rewardGift(code: string, r: EngineRoom) {
    const gift = openedGift(r.moduleState), id = r.moduleState.gifts?.pickerId ?? r.selectedIds[0];
    r.cue = `gift:${Date.now()}`;
    if (!gift || !id || gift.again) return;
    this.rememberScores(code, r);
    const points = Math.max(0, Math.trunc(Number(gift.value) || 0));
    const p = this.events.competitionParticipants(code).find((x) => x.id === id);
    if (p && points) this.events.updateCompetitionParticipant(code, id, { employeeScore: p.employeeScore + points });
    this.recordResult(code, r, new Set([id]), gift.reward);
  }
  private recordResult(code: string, r: EngineRoom, winnerIds: Set<string>, prize?: SampleItem["reward"]) {
    if (!r.currentGame) return;
    const names = (won: boolean) =>
      this.events.competitionParticipants(code)
        .filter((p) => r.selectedIds.includes(p.id) && winnerIds.has(p.id) === won)
        .map((p) => p.firstName);
    r.results = [
      ...r.results,
      {
        gameId: r.currentGame.id,
        title: r.currentGame.title,
        winners: names(true),
        losers: names(false),
        ...(prize ? { prize } : {}),
        finishedAt: new Date().toISOString(),
      },
    ].slice(-GamesService.MAX_RESULTS);
  }
  prize(
    code: string,
    token: string,
    input: {
      action: "add" | "remove" | "award";
      id?: string;
      name?: string;
      bonusPoints?: number;
      participantId?: string;
    },
  ) {
    this.events.authorize(code, token);
    const r = this.room(code);
    if (input.action === "add") {
      const name = String(input.name ?? "")
        .trim()
        .slice(0, 100);
      if (!name) throw new BadRequestException("Prize name is required");
      r.prizes.push({
        id: randomUUID(),
        name,
        bonusPoints: Math.max(0, Math.trunc(Number(input.bonusPoints) || 0)),
      });
    } else {
      const prize = r.prizes.find((p) => p.id === input.id);
      if (!prize) throw new NotFoundException("Prize not found");
      if (input.action === "remove")
        r.prizes = r.prizes.filter((p) => p.id !== prize.id);
      else {
        prize.awardedTo = input.participantId;
        if (input.participantId && prize.bonusPoints) {
          r.undo.push({
            participants: this.events
              .competitionParticipants(code)
              .map(
                ({ id, employeeScore, audienceScore, competitionStatus }) => ({
                  id,
                  employeeScore,
                  audienceScore,
                  competitionStatus,
                }),
              ),
            teams: r.teams.map((t) => ({
              ...t,
              participantIds: [...t.participantIds],
            })),
          });
          const p = this.events
            .competitionParticipants(code)
            .find((x) => x.id === input.participantId);
          if (p)
            this.events.updateCompetitionParticipant(code, p.id, {
              employeeScore: p.employeeScore + prize.bonusPoints,
            });
        }
      }
    }
    return this.changed(code);
  }
  playerInput(code: string, participantId: string, input: unknown) {
    const r = this.room(code);
    if (r.state !== "ROUND_ACTIVE")
      throw new BadRequestException("There is no active round");
    if (r.advance)
      throw new BadRequestException("This question is closed. The next one is coming up");
    const module = this.module(r);
    if (module) {
      const refusal = module.refuseInput
        ? module.refuseInput(r.moduleState, participantId, input, this.context(code, r))
        : participantId in r.moduleState.responses
          ? "You already submitted an answer for this prompt"
          : undefined;
      if (refusal) throw new BadRequestException(refusal);
      const person = this.events.competitionParticipants(code).find(p => p.id === participantId);
      const award = module.scorePlayerInput?.(r.moduleState, participantId, input, { ...this.context(code, r), now: this.playedUntil(r) });
      if (person && award) {
        const changes: Partial<Pick<Participant, "employeeScore" | "audienceScore" | "competitionStatus">> = {};
        if (person.category === "EMPLOYEE" && award.employeePoints) changes.employeeScore = person.employeeScore + award.employeePoints;
        if (award.audiencePoints) changes.audienceScore = person.audienceScore + award.audiencePoints;
        if (award.reinstate) changes.competitionStatus = "ACTIVE";
        if (Object.keys(changes).length) this.events.updateCompetitionParticipant(code, participantId, changes);
      }
      r.moduleState = module.onPlayerInput(
        r.moduleState,
        participantId,
        input,
        this.context(code, r),
      );
    }
    r.privateState.submissions = {
      ...(r.privateState.submissions as Record<string, unknown>),
      [participantId]: input,
    };
    this.checkSolved(code, r);
    this.changed(code);
    // Other phones look the same until the question is solved, a gift is taken or a letter is tried.
    this.rooms.scope(code).screensOnly =
      !r.advance && !["mystery-gifts", "spin-and-solve"].includes(r.currentGame?.id ?? "");
    return { accepted: true };
  }
  private initial(): EngineRoom {
    return {
      state: "LOBBY",
      queue: [],
      currentGame: null,
      timer: { endsAt: null, remainingMs: 0, paused: false },
      selectedIds: [],
      selectionMode: "SINGLE",
      selectionCount: 3,
      teams: [],
      prizes: [],
      leaderboardVisible: false,
      audienceVotingEnabled: false,
      cue: null,
      spotlight: { active: false, candidateIds: [], winnerIds: [] },
      privateState: { submissions: {} },
      moduleState: gameModules[0]!.createInitialState(),
      contentOverrides: {},
      gameLooks: {},
      audienceRevealed: false,
      audienceVotes: {},
      advance: null,
      results: [],
      undo: [],
    };
  }
  private room(code: string) {
    const { game } = this.rooms.scope(code);
    // Options added after a room was saved start at their default.
    if (!initialised.has(game)) Object.assign(game, { ...this.initial(), ...game });
    initialised.add(game);
    return game as EngineRoom;
  }
  private eligible(code: string, competitionStatus: Participant["competitionStatus"] = "ACTIVE") {
    return this.events
      .competitionParticipants(code)
      .filter(
        (p) =>
          p.category === "EMPLOYEE" &&
          p.status === "APPROVED" &&
          p.competitionStatus === competitionStatus &&
          p.connected,
      );
  }
  private fairOrder(people: Participant[]) {
    return [...people].sort(
      (a, b) => a.timesSelected - b.timesSelected || randomInt(2) - 1,
    );
  }
  private leastSelectedLanguage(people: Participant[]): "en" | "el" {
    return people.filter((p) => p.language === "en").length >=
      people.filter((p) => p.language === "el").length
      ? "en"
      : "el";
  }
  private module(r: EngineRoom) {
    return gameModules.find((m) => m.id === r.currentGame?.id);
  }
  private metadata(module: GameModule<ChallengeState>, r?: EngineRoom): GameModuleMetadata {
    const meta: GameModuleMetadata = {
      id: module.id,
      title: module.title,
      description: module.description,
      type: module.type,
      languageCompatibility: module.languageCompatibility,
      defaultDurationSec: module.defaultDurationSec,
      supportsAudienceVoting: module.supportsAudienceVoting,
      minPlayers: module.minPlayers,
      maxPlayers: module.maxPlayers,
      ...(module.equipment ? { equipment: module.equipment } : {}),
    };
    return applyLook(meta, module, r?.gameLooks[module.id]);
  }
  /** Now, on a clock that stands still while the round is paused, so a pause costs nobody speed points. */
  private playedUntil(r: EngineRoom) {
    const { startedAt } = r.moduleState;
    const { endsAt, paused, remainingMs } = r.timer;
    if (startedAt === null || (!endsAt && !paused)) return Date.now();
    const left = endsAt ? Date.parse(endsAt) - Date.now() : remainingMs;
    return startedAt + Math.max(0, (r.currentGame?.defaultDurationSec ?? 30) * 1000 - left);
  }
  private context(code: string, r: EngineRoom): GameContext {
    return {
      roomCode: code,
      now: Date.now(),
      players: this.events.competitionParticipants(code),
      config: r.currentGame ? { items: r.contentOverrides[r.currentGame.id] } : {},
      random: Math.random(),
    };
  }
  private beginModule(code: string, r: EngineRoom) {
    const module = this.module(r);
    if (!module) return;
    r.moduleState = module.onStart(
      module.createInitialState(),
      this.context(code, r),
    );
  }
  private applyModuleHostAction(
    code: string,
    r: EngineRoom,
    action: GameAction,
  ) {
    const module = this.module(r);
    if (module)
      r.moduleState = module.onHostAction(
        r.moduleState,
        action,
        this.context(code, r),
      );
  }
  private assignTeams(
    code: string,
    people: Participant[],
    count: number,
  ): Team[] {
    const teams = Array.from({ length: count }, (_, i) => ({
      id: randomUUID(),
      name: `Team ${i + 1}`,
      participantIds: [] as string[],
      score: 0,
    }));
    this.fairOrder(people).forEach((p, i) => {
      const team = teams[i % teams.length]!;
      team.participantIds.push(p.id);
      this.events.updateCompetitionParticipant(code, p.id, { teamId: team.id });
    });
    return teams;
  }
  /** Drops the current game (or the first one) and opens the next, or returns to the lobby. */
  private skipCurrent(code: string, r: EngineRoom) {
    const currentIndex = r.currentGame
      ? r.queue.findIndex((game) => game.queueId === r.currentGame?.queueId)
      : 0;
    if (currentIndex >= 0) r.queue.splice(currentIndex, 1);
    r.currentGame = r.queue[0] ?? null;
    r.state = r.currentGame ? "GAME_INTRO" : "LOBBY";
    r.timer = { endsAt: null, remainingMs: 0, paused: false };
    r.advance = null;
    r.spotlight.active = false;
    r.selectedIds = [];
    if (r.currentGame) this.beginModule(code, r);
  }
  /** The same game once more. The fair order puts whoever has played least on stage. */
  private playAgain(code: string, token: string, r: EngineRoom) {
    if (r.state !== "LEADERBOARD" || !r.currentGame)
      throw new BadRequestException("Finish the round before playing it again");
    const again = { mode: r.selectionMode, count: r.selectedIds.length, teams: r.teams.length };
    r.audienceVotingEnabled = false;
    r.audienceRevealed = false;
    r.leaderboardVisible = false;
    r.state = "GAME_INTRO";
    r.spotlight.active = false;
    r.selectedIds = [];
    this.beginModule(code, r);
    try {
      this.select(code, token, again);
    } catch (error) {
      if (!(error instanceof BadRequestException)) throw error;
      // Too few players are here for the same format, so the host chooses.
      r.state = "GAME_INTRO";
    }
  }
  private nextStep(code: string, r: EngineRoom) {
    const next: Partial<Record<GameState, GameState>> = {
      GAME_INTRO: "CONTESTANT_SELECTION",
      CONTESTANT_SELECTION: "ROUND_ACTIVE",
      ROUND_ACTIVE: "ROUND_REVIEW",
      ROUND_REVIEW: "SCORE_UPDATE",
      SCORE_UPDATE: "LEADERBOARD",
    };
    if (r.state === "LOBBY") {
      if (!r.queue.length)
        throw new BadRequestException("Add a game to the playlist first");
      r.currentGame = r.queue[0]!;
      r.state = "GAME_INTRO";
      this.beginModule(code, r);
    } else if (r.state === "LEADERBOARD") {
      // A finished poll belongs to this break; the next game or the podium starts clean.
      r.audienceVotingEnabled = false;
      r.audienceRevealed = false;
      const currentIndex = r.currentGame
        ? r.queue.findIndex((game) => game.queueId === r.currentGame?.queueId)
        : 0;
      if (currentIndex >= 0) r.queue.splice(currentIndex, 1);
      r.currentGame = r.queue[0] ?? null;
      r.state = r.currentGame ? "GAME_INTRO" : "FINAL_PODIUM";
      if (r.state === "FINAL_PODIUM") {
        r.cue = "fanfare";
        // The podium takes its winner from the scores.
        r.leaderboardVisible = true;
      } else this.beginModule(code, r);
    } else {
      r.state = next[r.state] ?? "LOBBY";
      if (r.state === "ROUND_ACTIVE") this.startTimer(r);
    }
  }
  private startTimer(r: EngineRoom) {
    // Read from the module, because a saved playlist may hold an older length. Zero means no clock.
    const ms = (this.module(r)?.defaultDurationSec ?? r.currentGame?.defaultDurationSec ?? 30) * 1000;
    if (!ms) {
      r.timer = { endsAt: null, remainingMs: 0, paused: false };
      return;
    }
    r.timer = {
      endsAt: new Date(Date.now() + ms).toISOString(),
      remainingMs: ms,
      paused: false,
    };
  }
  /** A correct answer reveals the solution, stops the clock and schedules the next prompt. */
  private checkSolved(code: string, r: EngineRoom) {
    const module = this.module(r);
    if (r.state !== "ROUND_ACTIVE" || r.advance || !r.currentGame || !module?.isSolved?.(r.moduleState, this.context(code, r)))
      return;
    r.moduleState = module.onHostAction(r.moduleState, { type: "reveal" }, this.context(code, r));
    r.timer = { endsAt: null, remainingMs: 0, paused: false };
    r.cue = `${module.closingCue?.(r.moduleState) ?? (module.winners ? "winner" : "correct")}:${Date.now()}`;
    r.advance = {
      at: Date.now() + GamesService.ADVANCE_DELAY_MS,
      queueId: r.currentGame.queueId,
      index: r.moduleState.index,
    };
  }
  /** Next prompt, or the round review after the last one. */
  private advance(code: string, r: EngineRoom) {
    const pending = r.advance;
    r.advance = null;
    const module = this.module(r);
    // The host may have moved on already; then there is nothing to do.
    if (
      !pending || !module || r.state !== "ROUND_ACTIVE" ||
      r.currentGame?.queueId !== pending.queueId || r.moduleState.index !== pending.index
    )
      return;
    if (module.hasNextPrompt?.(r.moduleState) ?? r.moduleState.index + 1 < r.moduleState.items.length) {
      r.moduleState = module.onHostAction(r.moduleState, { type: "next-prompt" }, this.context(code, r));
      this.startTimer(r);
    } else this.finishRound(r);
  }
  /** After the last prompt the round is over. The TV keeps the scores hidden until the host shows them. */
  private finishRound(r: EngineRoom) {
    r.cue = `round-end:${Date.now()}`;
    r.state = "LEADERBOARD";
    r.timer = { endsAt: null, remainingMs: 0, paused: false };
  }
  /** Time is up: show the answer, then move on to the next prompt like a correct answer does. */
  private expire(code: string, r: EngineRoom) {
    const module = this.module(r);
    r.timer = { endsAt: null, remainingMs: 0, paused: false };
    r.cue = `buzzer:${Date.now()}`;
    if (!module || !r.currentGame) {
      r.state = "ROUND_REVIEW";
      return;
    }
    r.moduleState = module.onTimerExpire(r.moduleState, this.context(code, r));
    // A gift box only has a prize once a player picks it, so there is nothing to show.
    // Only a room saved while the boxes still had a clock gets here.
    if (r.currentGame.id === "mystery-gifts") return;
    r.moduleState = module.onHostAction(r.moduleState, { type: "reveal" }, this.context(code, r));
    if (module.waitsForHost?.(r.moduleState)) return;
    r.advance = {
      at: Date.now() + GamesService.ADVANCE_DELAY_MS,
      queueId: r.currentGame.queueId,
      index: r.moduleState.index,
    };
  }
  private static readonly MAX_RESULTS = 200;
  private static readonly ADVANCE_DELAY_MS = 3000;
  /** When the room next changes by itself: the next prompt, or the end of the round. */
  private dueAt({ game }: RoomScope) {
    if (game.advance) return game.advance.at;
    return game.state === "ROUND_ACTIVE" && game.timer?.endsAt
      ? Date.parse(game.timer.endsAt)
      : null;
  }
  /** No server is always awake, so whichever request comes first after that moment runs this. */
  private tick(code: string) {
    const r = this.room(code);
    if (r.advance) this.advance(code, r);
    else this.expire(code, r);
  }
  private publicState(code: string): GamePublicState {
    const r = this.room(code),
      people = this.events.competitionParticipants(code),
      lookup = (id: string) => people.find((p) => p.id === id);
    return {
      state: r.state,
      currentGame: r.currentGame,
      timer: r.timer,
      selectedPlayers: r.selectedIds
        .map(lookup)
        .filter((p): p is Participant => !!p)
        .map(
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
      teams: r.teams.map((team) => ({
        ...team,
        score: r.leaderboardVisible ? team.score : 0,
      })),
      leaderboard: r.leaderboardVisible
        ? this.ranking(code)
        : [],
      leaderboardVisible: r.leaderboardVisible,
      audienceVotingEnabled: r.audienceVotingEnabled,
      audienceResults: r.audienceRevealed ? this.voteResults(r) : [],
      spotlight: r.spotlight,
      cue: r.cue,
      music: r.music,
      moduleState: this.module(r)?.getPublicState(r.moduleState) ?? { gameId: r.currentGame?.id ?? "" },
    };
  }
  private ranking(code: string) {
    return this.events
      .competitionParticipants(code)
      .filter((p) => p.category === "EMPLOYEE")
      .sort((a, b) => b.employeeScore - a.employeeScore)
      .map((p) => ({ id: p.id, firstName: p.firstName, score: p.employeeScore }));
  }
  private buildHostState(code: string): GameHostState {
    const r = this.room(code),
      pub = this.publicState(code),
      people = this.events.competitionParticipants(code);
    return {
      ...pub,
      // The dashboard needs the scores even while the TV hides them.
      leaderboard: this.ranking(code),
      teams: r.teams,
      queue: r.queue,
      privateState: {
        ...r.privateState,
        module: this.module(r)?.getHostPrivateState(r.moduleState),
      },
      participantPrivateState: people,
      prizes: r.prizes,
      selectionMode: r.selectionMode,
      selectionCount: r.selectionCount,
      results: r.results,
      audienceVotes: Object.entries(r.audienceVotes).map(([participantId, choice]) => ({ participantId, choice })),
    };
  }
  private playerStates(
    code: string,
  ): Array<{ id: string; state: GamePlayerState }> {
    const r = this.room(code),
      people = this.events.competitionParticipants(code);
    return people.map((p) => ({
      id: p.id,
      state: {
        state: r.state,
        language: p.language,
        prompt: r.currentGame?.title[p.language],
        personalScore: p.employeeScore,
        team: r.teams.find((t) => t.participantIds.includes(p.id)),
        timer: r.timer,
        status: p.competitionStatus,
        approvalStatus: p.status,
        audienceVotingEnabled: r.audienceVotingEnabled,
        audienceResults: r.audienceRevealed ? this.voteResults(r) : [],
        moduleState: this.module(r)?.getPlayerState(
          r.moduleState,
          p.id,
          p.language,
        ) ?? { gameId: r.currentGame?.id ?? "" },
      },
    }));
  }
  private voteResults(r: EngineRoom) {
    const counts = new Map<string, number>();
    for (const choice of Object.values(r.audienceVotes)) counts.set(choice, (counts.get(choice) ?? 0) + 1);
    return [...counts].map(([choice, votes]) => ({ choice, votes })).sort((a,b) => b.votes-a.votes);
  }
  /** Every change to a room ends here: it is saved, and all screens hear about it. */
  private changed(code: string) {
    this.rooms.scope(code).changed = true;
    return this.buildHostState(code);
  }
}
