import { RoomCode } from "@/components/ui";
import type { PublicLobbySnapshot } from "@gameon/types";

export function TvLobby({
  snapshot,
  qr,
}: {
  snapshot: PublicLobbySnapshot;
  qr: string | null;
}) {
  return (
    <section className="my-auto flex flex-wrap items-center justify-center gap-[5vw]">
      <div className="grid gap-[2vw]">
        <p className="text-tv-sm font-semibold tracking-[0.3em] text-cyan uppercase">
          Scan. Play. Laugh. Win.
        </p>
        <h1 className="max-w-[16ch] text-tv-lg text-balance">
          {snapshot.title}
        </h1>
        <p className="text-tv-sm text-muted">
          Scan the QR code or enter this code
          <br />
          Σκανάρετε το QR ή γράψτε τον κωδικό
        </p>
        <RoomCode
          code={snapshot.roomCode}
          className="w-fit rounded-[0.25em] bg-panel/80 px-[0.3em] py-[0.15em] text-tv-xl leading-none ring-1 ring-line"
        />
      </div>
      {qr && (
        <img
          className="w-[min(26vw,46vh)] min-w-60 rounded-3xl bg-white p-4 shadow-glow ring-8 ring-brand/30"
          src={qr}
          width={280}
          height={280}
          alt="Scan to join the room"
        />
      )}
    </section>
  );
}
