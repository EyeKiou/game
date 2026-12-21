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
}
export interface QueuedGame extends GameModuleMetadata {
  queueId: string;
}
export interface GameTimer {
  endsAt: string | null;
  remainingMs: number;
  paused: boolean;
}
export interface PublicModuleView {
  gameId: string;
  category?: string;
  prompt?: string;
  promptEl?: string;
  options?: string[];
  optionsEl?: string[];
  image?: string;
  hint?: string;
  hintEl?: string;
  puzzle?: string;
  puzzleCategory?: string;
  stage?: string;
  round?: number;
  boxes?: Array<{ id: string; label: string; claimed: boolean; selected: boolean }>;
  reveal?: string;
  finalistIds?: string[];
  promptIndex?: number;
}
export interface PlayerModuleView extends PublicModuleView {
  secretWord?: string;
  taboo?: string[];
  submitted?: boolean;
}
export interface GamePublicState {
  state: GameState;
  currentGame: GameModuleMetadata | null;
  timer: GameTimer;
  selectedPlayers: PublicParticipant[];
  teams: Array<{
    id: string;
    name: string;
    participantIds: string[];
    score: number;
  }>;
  leaderboard: Array<{ id: string; firstName: string; score: number }>;
  leaderboardVisible: boolean;
  audienceVotingEnabled: boolean;
  spotlight: { active: boolean; candidateIds: string[]; winnerIds: string[] };
  cue: string | null;
  moduleState: PublicModuleView;
  audienceResults: Array<{ choice: string; votes: number }>;
}
export interface GamePlayerState {
  state: GameState;
  language: Language;
  prompt?: string;
  options?: string[];
  personalScore: number;
  team?: { id: string; name: string; score: number };
  timer: GameTimer;
  status: CompetitionStatus;
  approvalStatus: ParticipantStatus;
  moduleState: PlayerModuleView;
  audienceVotingEnabled: boolean;
  audienceResults: Array<{ choice: string; votes: number }>;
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
  audienceVotes: Array<{ participantId: string; choice: string }>;
}
export interface LobbyEvents {
  "lobby:snapshot": PublicLobbySnapshot;
  "lobby:host-snapshot": LobbySnapshot;
  "lobby:participant-updated": Participant;
  "participant:profile": Participant;
  "game:public-state": GamePublicState;
  "game:player-state": GamePlayerState;
  "game:host-state": GameHostState;
}
