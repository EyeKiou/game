import { useEffect, useState } from "react";
import type { SendResult } from "@/hooks/usePlayerRoom";
import { cx } from "@/lib/cx";
import { copy, type Lang } from "@/lib/i18n";

const alphabets: Record<Lang, string[]> = {
  en: [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"],
  el: [..."ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ"],
};
const plain = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleUpperCase();
/** The same wait as on the server. */
const WAIT_MS = 5000;

/** Seconds left after a wrong letter. Counted on this phone, whose clock may differ from the server's. */
function useWait(waitUntil?: number) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!waitUntil) return setLeft(0);
    const end = Date.now() + WAIT_MS;
    const tick = () =>
      setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    tick();
    const timer = window.setInterval(tick, 200);
    return () => window.clearInterval(timer);
  }, [waitUntil]);
  return left;
}

/** The alphabet for Spin & Solve: tap letters until the phrase is complete. */
export function LetterPad({
  puzzle = "",
  tried,
  waitUntil,
  lang,
  onSend,
}: {
  puzzle?: string;
  tried: string[];
  waitUntil?: number;
  lang: Lang;
  onSend: (letter: string) => Promise<SendResult>;
}) {
  const t = copy[lang];
  const [sending, setSending] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const wait = useWait(waitUntil);
  // A letter is on its way until the room's own list has it.
  const busy = sending !== null && !tried.includes(sending);
  const found = plain(puzzle);

  async function send(letter: string) {
    navigator.vibrate?.(15);
    setFailed(false);
    setSending(letter);
    const result = await onSend(letter);
    // Refused means somebody was quicker; the fresh list already shows it.
    if (result !== "accepted") setSending(null);
    setFailed(result === "failed");
  }

  return (
    <div className="grid gap-3">
      <p role="status" className={cx("text-sm", !wait && "text-muted")}>
        {wait ? `${t.wrongLetter} ${wait}` : t.pickLetters}
      </p>
      <div className="grid grid-cols-6 gap-2">
        {alphabets[lang].map((letter) => {
          const used = tried.includes(letter);
          const hit = used && found.includes(letter);
          return (
            <button
              key={letter}
              type="button"
              disabled={used || busy || wait > 0}
              aria-label={
                used
                  ? `${letter}, ${hit ? t.letterFound : t.letterMissed}`
                  : letter
              }
              onClick={() => void send(letter)}
              className={cx(
                "grid min-h-12 touch-manipulation place-items-center rounded-xl font-display text-xl font-bold ring-1 transition select-none motion-reduce:transition-none",
                hit && "bg-success/15 text-success ring-success/50",
                used && !hit && "bg-canvas text-muted line-through opacity-40 ring-line",
                !used &&
                  "bg-raised ring-line hover:ring-brand/60 active:scale-95 disabled:opacity-50 motion-reduce:active:scale-100",
                sending === letter && busy && "ring-2 ring-cyan",
              )}
            >
              {letter}
            </button>
          );
        })}
      </div>
      {failed && (
        <p role="alert" className="text-sm text-danger">
          {t.sendFailed}
        </p>
      )}
    </div>
  );
}
