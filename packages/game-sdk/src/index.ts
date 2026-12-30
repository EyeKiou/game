import type { GameModuleMetadata, Language, Participant, PlayerModuleView, PublicModuleView } from "@gameon/types";

export interface GameAction {
  type: string;
  payload?: unknown;
}

export interface GameContext {
  roomCode: string;
  now: number;
  players: readonly Participant[];
  config: unknown;
  /** A fresh number from 0 up to 1, so modules can pick at random and stay pure. */
  random?: number;
}

/** Modules are pure: the engine owns timers, persistence, authorization, and broadcasts. */
export interface GameModule<TState = unknown> extends GameModuleMetadata {
  createInitialState(): TState;
  onStart(state: TState, context: GameContext): TState;
  onPlayerInput(
    state: TState,
    participantId: string,
    input: unknown,
    context: GameContext,
  ): TState;
  /** Why this input does not count, or nothing when it does. Without it, players get one answer per prompt. */
  refuseInput?(state: TState, participantId: string, input: unknown, context: GameContext): string | undefined;
  onTimerExpire(state: TState, context: GameContext): TState;
  onHostAction(state: TState, action: GameAction, context: GameContext): TState;
  /** True once the current prompt is finished, usually by a correct answer; the engine then moves on to the next one. */
  isSolved?(state: TState, context?: GameContext): boolean;
  /** The TV cue when a prompt is finished, for games where that can happen without a correct answer. */
  closingCue?(state: TState): string;
  /** When time runs out the host still has to pick the winner, so the engine waits instead of moving on. */
  waitsForHost?(state: TState): boolean;
  /** Overrides the engine's rule that a round ends after the last prompt. */
  hasNextPrompt?(state: TState): boolean;
  /** Player or team ids that won the round, for games the host referees in the room. */
  winners?(state: TState): string[];
  /** The TV cue for a step towards the target, in games the host counts. */
  scoreCue?: string;
  scorePlayerInput?(state: TState, participantId: string, input: unknown, context: GameContext): { employeePoints: number; audiencePoints: number; reinstate?: boolean };
  getPublicState(state: TState, language?: Language): PublicModuleView;
  getHostPrivateState(state: TState): unknown;
  getPlayerState(
    state: TState,
    participantId: string,
    language: Language,
  ): PlayerModuleView;
}

export interface GameDefinition<TConfig = unknown, TState = unknown> {
  metadata: GameModuleMetadata;
  validateConfig(input: unknown): TConfig;
  createInitialState(config: TConfig): TState;
  transition(state: TState, action: GameAction): TState;
  module?: GameModule<TState>;
}
