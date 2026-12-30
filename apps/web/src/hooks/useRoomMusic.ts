import { useEffect, useRef, useState } from "react";
import { API } from "@/lib/api";
import type { RoomMusic } from "@gameon/types";

/** Plays the host's own song on the TV and holds its place while a game is on. */
export function useRoomMusic(
  code: string,
  music: RoomMusic | undefined,
  /** False while something else should be heard. */
  allowed: boolean,
) {
  const [enabled, setEnabled] = useState(false);
  const [song, setSong] = useState<{ id: string; url: string } | null>(null);
  const player = useRef<HTMLAudioElement | null>(null);
  const { id, parts = 0, type } = music ?? {};
  const volume = music?.volume ?? 0.5;
  const src = song && song.id === id ? song.url : undefined;
  const on = !!src && !!music?.playing && allowed;

  // The song arrives in pieces, once, and only where it will be heard.
  useEffect(() => {
    if (!enabled || !id) return;
    let active = true;
    let url: string | undefined;
    const load = async (attempt = 0): Promise<void> => {
      try {
        const pieces = await Promise.all(
          Array.from({ length: parts }, async (_, part) => {
            const response = await fetch(
              `${API}/games/${code}/music/${id}/${part}`,
            );
            if (!response.ok) throw new Error("Song unavailable");
            return response.blob();
          }),
        );
        if (!active) return;
        url = URL.createObjectURL(new Blob(pieces, { type }));
        setSong({ id, url });
      } catch {
        if (!active || attempt >= 3) return;
        await new Promise((done) => setTimeout(done, 2000 * (attempt + 1)));
        if (active) await load(attempt + 1);
      }
    };
    void load();
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [enabled, code, id, parts, type]);

  useEffect(() => {
    if (!enabled || !player.current) return;
    player.current.pause();
    if (src) player.current.src = src;
  }, [src, enabled]);

  useEffect(() => {
    if (player.current) player.current.volume = volume;
  }, [volume, enabled]);

  useEffect(() => {
    if (!enabled || !player.current) return;
    if (on) void player.current.play().catch(() => {});
    else player.current.pause();
  }, [on, src, enabled]);

  useEffect(
    () => () => {
      player.current?.pause();
      player.current = null;
    },
    [],
  );

  async function turnOn() {
    if (!player.current) {
      // Safari only lets a player start by itself later if it once started inside a tap.
      const audio = new Audio("/sounds/round-timer.m4a");
      player.current = audio;
      audio.loop = true;
      audio.muted = true;
      await audio.play().catch(() => {});
      audio.pause();
      audio.muted = false;
    }
    setEnabled(true);
  }
  function turnOff() {
    player.current?.pause();
    player.current = null;
    setSong(null);
    setEnabled(false);
  }
  return { turnOn, turnOff, playing: enabled && on };
}
