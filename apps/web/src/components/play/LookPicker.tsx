import { Camera } from "lucide-react";
import { Button, buttonClass, Field } from "@/components/ui";
import { cx } from "@/lib/cx";
import type { copy, Lang } from "@/lib/i18n";
import { compressPhoto } from "@/lib/image";

export const avatars = [
  "🎉",
  "🦊",
  "🐼",
  "🦄",
  "🐸",
  "🐯",
  "🐙",
  "👑",
  "🚀",
  "🌈",
  "⚡",
  "🎭",
];

/** Avatar grid plus an optional selfie. */
export function LookPicker({
  t,
  avatar,
  photo,
  onAvatar,
  onPhoto,
  onError,
}: {
  t: (typeof copy)[Lang];
  avatar: string;
  photo: string;
  onAvatar: (avatar: string) => void;
  onPhoto: (photo: string) => void;
  onError: (message: string) => void;
}) {
  async function choose(file?: File) {
    if (!file) return;
    try {
      onPhoto(await compressPhoto(file));
      onError("");
    } catch {
      onError(t.photoError);
    }
  }
  return (
    <>
      <Field label={t.avatar} group>
        <div className="grid grid-cols-4 gap-2 min-[400px]:grid-cols-6">
          {avatars.map((option) => (
            <button
              type="button"
              key={option}
              aria-pressed={avatar === option}
              onClick={() => onAvatar(option)}
              className={cx(
                "aspect-square min-h-11 touch-manipulation rounded-xl bg-raised text-2xl",
                avatar === option && "ring-2 ring-cyan",
              )}
            >
              {option}
            </button>
          ))}
        </div>
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        {photo && (
          <img
            src={photo}
            alt={t.selfie}
            width={44}
            height={44}
            className="size-11 rounded-xl object-cover"
          />
        )}
        <label
          className={cx(
            buttonClass(),
            "flex-1 cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-cyan",
          )}
        >
          <Camera size={18} aria-hidden />
          {photo ? t.selfieReady : `${t.selfie} (${t.optional})`}
          <input
            className="sr-only"
            type="file"
            accept="image/*"
            capture="user"
            onChange={(e) => {
              void choose(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        {photo && (
          <Button variant="danger" onClick={() => onPhoto("")}>
            {t.removeSelfie}
          </Button>
        )}
      </div>
    </>
  );
}
