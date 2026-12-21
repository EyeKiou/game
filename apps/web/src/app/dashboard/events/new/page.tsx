"use client";
import {
  Check,
  Gamepad2,
  Loader2,
  MonitorPlay,
  QrCode,
  Sparkles,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { PageHeader } from "@/components/dashboard/DashboardUI";
import { Button, Card, ErrorText, Field, Input } from "@/components/ui";
import { accountRequest } from "@/lib/account";
import { errorMessage } from "@/lib/api";
import { cx } from "@/lib/cx";

/** What happens after the room exists, all done on the host screen. */
const nextSteps = [
  {
    Icon: Gamepad2,
    title: "Pick your games",
    text: "Build a playlist from the game library. Change the order any time.",
  },
  {
    Icon: QrCode,
    title: "Invite everyone",
    text: "Open the TV screen. Guests scan the QR code and join from their phones.",
  },
  {
    Icon: MonitorPlay,
    title: "Run the show",
    text: "One button moves the show on: intro, contestants, rounds and the podium.",
  },
];

export default function NewEventPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function create(e: FormEvent) {
    e.preventDefault();
    // The button stays enabled until the request starts, so explain a blank name inline.
    if (!title.trim()) {
      setError("Give your event a name first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const room = await accountRequest<{ roomCode: string }>("/events", {
        method: "POST",
        body: JSON.stringify({ title }),
      });
      router.push(`/host/${room.roomCode}`);
    } catch (err) {
      setError(errorMessage(err, "Could not create the event"));
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Create event"
        title="Start a new game show"
        description="It takes one step to open a room. Everything else is set up from the host screen."
      />
      <ol className="grid gap-3 sm:grid-cols-4" aria-label="Steps">
        {["Name your event", ...nextSteps.map((s) => s.title)].map(
          (name, i) => (
            <li
              key={name}
              aria-current={i === 0 ? "step" : undefined}
              className={cx(
                "flex items-center gap-2 border-t-2 pt-2 text-sm font-semibold",
                i === 0 ? "border-cyan text-white" : "border-line text-muted",
              )}
            >
              <span className="font-display tabular-nums">{i + 1}</span>
              {name}
            </li>
          ),
        )}
      </ol>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card
          title="Name your event"
          hint="Guests see this on the TV and on their phones."
          className="ring-brand/40"
        >
          <form className="grid gap-5" onSubmit={(e) => void create(e)}>
            <Field label="Event name">
              <Input
                name="title"
                required
                maxLength={100}
                autoFocus
                autoComplete="off"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="EYEKIOU Christmas Party…"
                className="min-h-14 text-lg"
              />
            </Field>
            <ErrorText>{error}</ErrorText>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={busy}
            >
              {busy ? (
                <Loader2
                  size={18}
                  aria-hidden
                  className="animate-spin motion-reduce:animate-none"
                />
              ) : (
                <Sparkles size={18} aria-hidden />
              )}
              {busy ? "Creating…" : "Create event and open host screen"}
            </Button>
          </form>
        </Card>
        <Card title="What happens next">
          <ol className="grid gap-4">
            {nextSteps.map(({ Icon, title: step, text }) => (
              <li key={step} className="flex gap-3">
                <span
                  aria-hidden
                  className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/15 text-brand-soft"
                >
                  <Icon size={20} />
                </span>
                <div>
                  <p className="font-semibold">{step}</p>
                  <p className="text-sm text-muted">{text}</p>
                </div>
              </li>
            ))}
            <li className="flex items-center gap-2 text-sm text-success">
              <Check size={16} aria-hidden />
              Scores, prizes and the final podium are tracked for you.
            </li>
          </ol>
        </Card>
      </div>
    </>
  );
}
