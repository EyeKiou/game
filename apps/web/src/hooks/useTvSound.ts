import { useEffect, useRef, useState } from "react";
import {
  playBuzzer,
  playCelebration,
  playCorrect,
  playFanfare,
  playFlip,
  playGoal,
  playOut,
  playPause,
  playPoint,
  playResume,
  playRoundEnd,
  playSkip,
  playStop,
  playTick,
  playWinner,
} from "@/lib/sounds";
import type { GamePublicState } from "@gameon/types";
import { useRoomMusic } from "./useRoomMusic";
import { useRoundMusic } from "./useRoundMusic";

/** Which sound each host cue plays. Unknown cues fall back to the buzzer. */
const cueSounds: Array<
  [prefix: string, play: (context: AudioContext) => void]
> = [
  ["fanfare", playFanfare],
  ["winner", playWinner],
  ["gift", playWinner],
  ["goal", playGoal],
  ["flip", playFlip],
  ["point", playPoint],
  ["out", playOut],
  ["correct", playCorrect],
  ["pause", playPause],
  ["resume", playResume],
  ["skip", playSkip],
  ["stop", playStop],
  ["round-end", playRoundEnd],
];

/** Plays host cues, round music and the winner celebration. Browsers stay silent until someone clicks. */
export function useTvSound(
  cue: string | null,
  celebrating: boolean,
  /** Seconds left on the round clock, for the music and the final ticks. */
  secondsLeft: number | null,
  code: string,
  game: GamePublicState | null,
) {
  const [enabled, setEnabled] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const playing = game?.state === "ROUND_ACTIVE";
  const song = game?.music;
  // The host can let the room's song carry on through the games.
  const songOnly = !!song?.playing && song.duringGames;
  const roomMusic = useRoomMusic(
    code,
    song,
    !celebrating && !game?.timer.paused && (!playing || songOnly),
  );
  const music = useRoundMusic(
    songOnly ? null : secondsLeft,
    game?.currentGame?.id,
    // Mystery Gifts has no clock to follow.
    playing && !songOnly && !!game.moduleState.gift,
  );

  useEffect(() => {
    if (!enabled || !cue || !audio.current) return;
    const play = cueSounds.find(([prefix]) => cue.startsWith(prefix))?.[1];
    (play ?? playBuzzer)(audio.current);
  }, [cue, enabled]);

  // The music carries the round; sharp ticks mark only the last three seconds.
  useEffect(() => {
    if (!enabled || !audio.current || secondsLeft === null || secondsLeft < 1)
      return;
    if (secondsLeft <= 3)
      playTick(audio.current, "urgent", secondsLeft % 2 === 0);
  }, [secondsLeft, enabled]);

  useEffect(() => {
    if (enabled && celebrating && audio.current) playCelebration(audio.current);
  }, [celebrating, enabled]);

  // Release the audio device when the TV page goes away.
  useEffect(
    () => () => {
      void audio.current?.close();
      audio.current = null;
    },
    [],
  );

  async function turnOn() {
    audio.current ??= new AudioContext();
    await Promise.all([
      audio.current.resume(),
      music.turnOn(),
      roomMusic.turnOn(),
    ]);
    setEnabled(true);
  }
  /** Closing the context also cuts off whatever is still playing. */
  function turnOff() {
    void audio.current?.close();
    audio.current = null;
    music.turnOff();
    roomMusic.turnOff();
    setEnabled(false);
  }
  return { enabled, turnOn, turnOff };
}
