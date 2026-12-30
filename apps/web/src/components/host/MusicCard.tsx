import { Music, Pause, Play, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Button, Card, ErrorText } from "@/components/ui";
import type { Send } from "@/hooks/useHostRoom";
import { errorMessage } from "@/lib/api";
import { MAX_SONG_MB, uploadSong } from "@/lib/uploadSong";
import type { RoomMusic } from "@gameon/types";

/** The host's own song for the TV: upload, replace, pause, volume. */
export function MusicCard({
  code,
  token,
  music,
  send,
}: {
  code: string;
  token: string;
  music?: RoomMusic;
  send: Send;
}) {
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  const update = (change: Partial<RoomMusic>) =>
    void send("music", change, "PUT");

  async function upload(file: File) {
    setError("");
    setProgress(0);
    try {
      const song = await uploadSong(code, token, file, setProgress);
      await send("music", song, "PUT");
    } catch (e) {
      setError(errorMessage(e, "The song did not upload. Please try again."));
    }
    setProgress(null);
  }

  return (
    <Card
      title="Room music"
      hint="Plays on the TV in the lobby and between games. Click Sound once on the TV."
    >
      <input
        ref={picker}
        type="file"
        accept="audio/*,.mp3,.m4a"
        className="sr-only"
        tabIndex={-1}
        aria-label="Song file"
        onChange={(e) => {
          const file = e.target.files?.[0];
          // Lets the host pick the same file again after a problem.
          e.target.value = "";
          if (file) void upload(file);
        }}
      />
      {music && (
        <>
          <div className="flex items-center gap-3">
            <Music size={18} className="shrink-0 text-cyan" aria-hidden />
            <b className="min-w-0 flex-1 wrap-break-word">{music.name}</b>
            <Button onClick={() => update({ playing: !music.playing })}>
              {music.playing ? (
                <Pause size={16} aria-hidden />
              ) : (
                <Play size={16} aria-hidden />
              )}
              {music.playing ? "Pause" : "Play"}
            </Button>
          </div>
          <label className="grid gap-2 text-sm font-semibold">
            Volume
            <input
              // A new key takes over a change made on another device.
              key={music.volume}
              type="range"
              min={0}
              max={100}
              step={5}
              defaultValue={Math.round(music.volume * 100)}
              className="min-h-8 w-full accent-brand"
              onPointerUp={(e) =>
                update({ volume: Number(e.currentTarget.value) / 100 })
              }
              onKeyUp={(e) =>
                update({ volume: Number(e.currentTarget.value) / 100 })
              }
            />
          </label>
          <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
            <input
              type="checkbox"
              className="size-5 accent-brand"
              checked={music.duringGames}
              onChange={(e) => update({ duringGames: e.target.checked })}
            />
            Play it during the games too
          </label>
        </>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          variant={music ? "secondary" : "primary"}
          disabled={progress !== null}
          aria-busy={progress !== null}
          onClick={() => picker.current?.click()}
        >
          <Upload size={16} aria-hidden />
          {progress !== null
            ? `Uploading ${Math.round(progress * 100)}%`
            : music
              ? "Change song"
              : "Upload a song"}
        </Button>
        {music && (
          <Button
            variant="quiet"
            disabled={progress !== null}
            onClick={() => void send("music", undefined, "DELETE")}
          >
            <Trash2 size={16} aria-hidden /> Remove
          </Button>
        )}
      </div>
      {error && <ErrorText>{error}</ErrorText>}
      <p className="text-sm text-muted">
        MP3 or M4A, up to {MAX_SONG_MB} MB. Use music you have the right to play
        at your event.
      </p>
    </Card>
  );
}
