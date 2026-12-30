export type Language = "en" | "el";
export type ParticipantCategory = "EMPLOYEE" | "GUEST";
export type ParticipantStatus = "PENDING" | "APPROVED" | "REJECTED" | "KICKED";
export type GameState =
  | "LOBBY"
  | "GAME_INTRO"
  | "CONTESTANT_SELECTION"
  | "ROUND_ACTIVE"
  | "ROUND_REVIEW"
  | "SCORE_UPDATE"
  | "LEADERBOARD"
  | "FINAL_PODIUM";
export type CompetitionStatus = "ACTIVE" | "ELIMINATED" | "FINALIST";
export type SelectionMode =
  "SINGLE" | "DUEL" | "MULTI" | "TEAMS" | "ALL_EMPLOYEES";

export interface Participant {
  id: string;
  firstName: string;
  department: string;
  language: Language;
  category: ParticipantCategory;
  status: ParticipantStatus;
  avatar: string;
  photoUrl?: string;
  connected: boolean;
  createdAt: string;
  timesSelected: number;
  employeeScore: number;
  audienceScore: number;
  competitionStatus: CompetitionStatus;
  teamId?: string;
}
export interface LobbySnapshot {
  id: string;
  title: string;
  roomCode: string;
  state: GameState;
  qrVisible: boolean;
  participants: Participant[];
  counts: { connected: number; employees: number; guests: number };
}
export type PublicParticipant = Omit<
  Participant,
  | "status"
  | "timesSelected"
  | "employeeScore"
  | "audienceScore"
  | "competitionStatus"
  | "teamId"
>;
export type PublicLobbySnapshot = Omit<LobbySnapshot, "participants"> & {
  participants: PublicParticipant[];
};

export interface GameModuleMetadata {
  id: string;
  title: Record<Language, string>;
  description: Record<Language, string>;
  type: "digital" | "physical" | "hybrid";
  languageCompatibility: "all" | "same_language_only" | "parallel_bilingual";
  defaultDurationSec: number;
  supportsAudienceVoting: boolean;
  minPlayers: number;
  maxPlayers: number;
  /** What the host has to prepare, for games played in the room. */
  equipment?: Record<Language, string[]>;
  /** A cover the host uploaded or linked for this room; absent means the game's own art. */
  cover?: string;
}
export interface QueuedGame extends GameModuleMetadata {
  queueId: string;
}
export interface GameTimer {
  endsAt: string | null;
  remainingMs: number;
  paused: boolean;
}
/** Whose turn it is in Describe the Word. Holds nothing secret. */
export interface WordTurnView {
  /** Counts from 1. */
  number: number;
  total: number;
  sideId: string;
  /** Absent when everyone plays together. */
  sideName?: string;
  memberIds: string[];
  giverId: string;
  giverName: string;
  /** Time is up, and the host has not started the next turn yet. */
  ended: boolean;
  /** Absent on the last turn. The name is known once this turn has ended. */
  next?: { sideName?: string; giverName?: string };
  sides: Array<{ id: string; name?: string; words: number }>;
}
/** Mystery Gifts: who is picking. Holds nothing about the closed boxes. */
export interface GiftView {
  pickerId?: string;
  pickerName: string;
  /** This player opened a box, so the next one is up. */
  done: boolean;
  /** The open box was a second chance: the same player picks again. */
  again: boolean;
  step: number;
}
export interface PublicModuleView {
  gameId: string;
  category?: string;
  prompt?: string;
  promptEl?: string;
  options?: string[];
  optionsEl?: string[];
  /** One picture per option, same order: an emoji or a photo URL. */
  optionImages?: string[];
  image?: string;
  hint?: string;
  hintEl?: string;
  puzzle?: string;
  puzzleCategory?: string;
  stage?: string;
  round?: number;
  boxes?: Array<{ id: string; label: string; claimed: boolean; selected: boolean }>;
  reveal?: string;
  /** The Greek text, when the TV shows both. */
  revealEl?: string;
  finalistIds?: string[];
  promptIndex?: number;
  /** Players knocked out of this round only; they stay in the show. */
  outIds?: string[];
  /** Goals, cups or flips per side, for games played to a target. A side is a player or a team. */
  goals?: Array<{ id: string; count: number }>;
  goalTarget?: number;
  /** The player or team that won this round. */
  winnerIds?: string[];
  /** Describe the Word only. */
  turn?: WordTurnView;
  /** Mystery Gifts only. */
  gift?: GiftView;
}
export interface PlayerModuleView extends PublicModuleView {
  secretWord?: string;
  taboo?: string[];
  submitted?: boolean;
  /** Spin & Solve: letters nobody can send again, right or wrong. */
  triedLetters?: string[];
  /** Spin & Solve: when this player may guess again after a wrong letter. */
  waitUntil?: number;
}
/** The song the host uploaded for the room. The TV plays it between the games. */
export interface RoomMusic {
  id: string;
  name: string;
  /** Such as audio/mpeg. */
  type: string;
  /** How many pieces the file was sent in. */
  parts: number;
  playing: boolean;
  /** From 0 to 1. */
  volume: number;
  /** Replaces the games' own music too. */
  duringGames: boolean;
}
export interface GamePublicState {
  state: GameState;
  currentGame: GameModuleMetadata | null;
  timer: GameTimer;
  selectedPlayers: PublicParticipant[];
  teams: Array<{
    id: string;
    name: string;
    /** An emoji, an uploaded picture link or an http(s) link. */
    image?: string;
    participantIds: string[];
    score: number;
  }>;
  leaderboard: Array<{ id: string; firstName: string; score: number }>;
  leaderboardVisible: boolean;
  audienceVotingEnabled: boolean;
  spotlight: { active: boolean; candidateIds: string[]; winnerIds: string[] };
  cue: string | null;
  music?: RoomMusic;
  moduleState: PublicModuleView;
  audienceResults: Array<{ choice: string; votes: number }>;
}
export interface GamePlayerState {
  state: GameState;
  language: Language;
  prompt?: string;
  options?: string[];
  personalScore: number;
  team?: { id: string; name: string; score: number; image?: string };
  timer: GameTimer;
  status: CompetitionStatus;
  approvalStatus: ParticipantStatus;
  moduleState: PlayerModuleView;
  audienceVotingEnabled: boolean;
  audienceResults: Array<{ choice: string; votes: number }>;
}
/** How one refereed round ended, kept with the room. */
export interface RoundResult {
  gameId: string;
  title: Record<Language, string>;
  /** Names at the time, so the record survives players leaving. */
  winners: string[];
  losers: string[];
  /** What the winner got, when it was a gift. */
  prize?: Record<Language, string>;
  finishedAt: string;
}
export interface GameHostState extends GamePublicState {
  queue: QueuedGame[];
  privateState: Record<string, unknown>;
  participantPrivateState: Array<Participant & { token?: never }>;
  prizes: Array<{
    id: string;
    name: string;
    bonusPoints: number;
    awardedTo?: string;
  }>;
  selectionMode: SelectionMode;
  selectionCount: number;
  /** Oldest first. */
  results: RoundResult[];
  audienceVotes: Array<{ participantId: string; choice: string }>;
}
/** What each kind of screen gets from `/live/:code/...`. */
interface Live {
  /** Goes up with every change to the room. */
  version: number;
  /** Milliseconds until the room changes by itself, or null. */
  dueInMs: number | null;
}
export interface TvLive extends Live {
  snapshot: PublicLobbySnapshot;
  game: GamePublicState;
}
export interface HostLive extends Live {
  snapshot: LobbySnapshot;
  game: GameHostState;
}
export interface PlayerLive extends Live {
  title: string;
  participant: Participant;
  game: GamePlayerState | null;
}
