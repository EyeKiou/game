import { useEffect, useRef, useState } from "react";
import { roundTrack } from "@/lib/roundMusic";

/**
 * Plays the game's own music with the clock, looping if a round outlasts it. It holds its
 * place on pause and between prompts, and starts over with the next game. Browsers stay silent until `turnOn` runs from a tap.
 */
export function useRoundMusic(
  /** Seconds left on the round clock, or null when no clock is running. */
  secondsLeft: number | null,
  /** The game on stage, which decides the track. */
  gameId?: string,
  /** Plays without a clock, for a game that has none. */
  untimed = false,
) {
  const [enabled, setEnabled] = useState(false);
  const music = useRef<HTMLAudioElement | null>(null);
  const src = roundTrack(gameId);
  const running = untimed || (secondsLeft !== null && secondsLeft > 0);

  // The same player is kept for every track: a new one would need another tap to unlock.
  useEffect(() => {
    if (enabled && music.current) music.current.src = src;
  }, [src, enabled]);

  useEffect(() => {
    const track = music.current;
    if (!enabled || !track) return;
    if (running) {
      void track.play().catch(() => {});
      return;
    }
    track.pause();
  }, [running, src, enabled]);

  useEffect(
    () => () => {
      music.current?.pause();
      music.current = null;
    },
    [],
  );

  async function turnOn() {
    if (!music.current) {
      music.current = new Audio(src);
      music.current.loop = true;
      music.current.preload = "auto";
      // Starting playback inside the tap unlocks it for later, unprompted starts.
      await music.current.play().catch(() => {});
      if (!running) music.current.pause();
    }
    setEnabled(true);
  }
  function turnOff() {
    music.current?.pause();
    music.current = null;
    setEnabled(false);
  }
  return { enabled, turnOn, turnOff };
}
