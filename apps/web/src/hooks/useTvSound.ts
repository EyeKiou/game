import { useEffect, useRef, useState } from "react";
import {
  playBuzzer,
  playCelebration,
  playCorrect,
  playFanfare,
  playPause,
  playResume,
  playRoundEnd,
  playSkip,
  playStop,
  playTick,
} from "@/lib/sounds";

/** Which sound each host cue plays. Unknown cues fall back to the buzzer. */
const cueSounds: Array<
  [prefix: string, play: (context: AudioContext) => void]
> = [
  ["fanfare", playFanfare],
  ["correct", playCorrect],
  ["pause", playPause],
  ["resume", playResume],
  ["skip", playSkip],
  ["stop", playStop],
  ["round-end", playRoundEnd],
];

/** Plays host cues and the winner celebration. Browsers stay silent until someone clicks. */
export function useTvSound(
  cue: string | null,
  celebrating: boolean,
  /** Seconds left on the round clock, for the countdown ticks. */
  secondsLeft: number | null = null,
) {
  const [enabled, setEnabled] = useState(false);
  const audio = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (!enabled || !cue || !audio.current) return;
    const play = cueSounds.find(([prefix]) => cue.startsWith(prefix))?.[1];
    (play ?? playBuzzer)(audio.current);
  }, [cue, enabled]);

  // Every second ticks: quietly at first, louder in the last ten, sharp in the last three.
  useEffect(() => {
    if (!enabled || !audio.current || secondsLeft === null || secondsLeft < 1)
      return;
    playTick(
      audio.current,
      secondsLeft <= 3 ? "urgent" : secondsLeft <= 10 ? "near" : "calm",
      secondsLeft % 2 === 0,
    );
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
    await audio.current.resume();
    setEnabled(true);
  }
  /** Closing the context also cuts off whatever is still playing. */
  function turnOff() {
    void audio.current?.close();
    audio.current = null;
    setEnabled(false);
  }
  return { enabled, turnOn, turnOff };
}
