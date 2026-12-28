import { Ellipsis, Minus, Plus } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { Avatar, Badge, Button } from "@/components/ui";
import type { Send } from "@/hooks/useHostRoom";
import { cx } from "@/lib/cx";
import type { GameHostState, Participant } from "@gameon/types";

/** −100 / +100 as one joined control, for a player or a team. */
export function PointButtons({
  name,
  onScore,
}: {
  name: string;
  onScore: (delta: number) => void;
}) {
  const half =
    "inline-flex min-h-11 items-center gap-1 px-3 text-sm font-semibold tabular-nums transition active:scale-[0.97] motion-reduce:active:scale-100";
  return (
    <span
      role="group"
      aria-label={`Points for ${name}`}
      className="inline-flex shrink-0 overflow-hidden rounded-xl bg-raised ring-1 ring-inset ring-line"
    >
      <button
        type="button"
        aria-label={`Take 100 points from ${name}`}
        onClick={() => onScore(-100)}
        className={cx(half, "text-muted hover:bg-danger/10 hover:text-danger")}
      >
        <Minus size={14} aria-hidden />
        100
      </button>
      <span aria-hidden className="w-px bg-line" />
      <button
        type="button"
        aria-label={`Give 100 points to ${name}`}
        onClick={() => onScore(100)}
        className={cx(
          half,
          "text-white hover:bg-success/10 hover:text-success",
        )}
      >
        <Plus size={14} aria-hidden />
        100
      </button>
    </span>
  );
}

/** A player's picture with a dot that says whether their phone is connected. */
export function PresenceAvatar({ person }: { person: Participant }) {
  return (
    <span className="relative shrink-0">
      <Avatar person={person} />
      <span
        className={cx(
          "absolute -right-0.5 -bottom-0.5 size-3.5 rounded-full ring-[3px] ring-panel",
          person.connected ? "bg-success" : "bg-line-strong",
        )}
        aria-hidden
      />
      <span className="sr-only">{person.connected ? "Online" : "Offline"}</span>
    </span>
  );
}

/** First three places get a medal tint; the rest a quiet number. */
function Rank({ rank }: { rank: number }) {
  const medal = [
    "bg-yellow text-canvas",
    "bg-[#d9dde8] text-canvas",
    "bg-[#e0a36b] text-canvas",
  ][rank - 1];
  return (
    <span
      className={cx(
        "grid size-7 shrink-0 place-items-center rounded-lg font-display text-sm font-bold tabular-nums",
        medal ?? "text-muted",
      )}
    >
      <span className="sr-only">Rank </span>
      {rank}
    </span>
  );
}

/** A tray of secondary actions that opens under its row. */
function MoreTray({
  name,
  open,
  onToggle,
  id,
}: {
  name: string;
  open: boolean;
  onToggle: () => void;
  id: string;
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={id}
      aria-label={`More actions for ${name}`}
      title="More actions"
      onClick={onToggle}
      className={cx(
        "grid size-11 shrink-0 place-items-center rounded-xl transition",
        open
          ? "bg-brand/20 text-white ring-1 ring-inset ring-brand/50"
          : "text-muted hover:bg-white/5 hover:text-white",
      )}
    >
      <Ellipsis size={18} aria-hidden />
    </button>
  );
}

export function ActionGroup({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div role="group" aria-label={label} className="grid gap-2">
      <span className="text-xs font-semibold tracking-wide text-muted uppercase">
        {label}
      </span>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

/**
 * One scoring player: rank, picture with presence, score and the ±100 buttons up front.
 * Profile actions passed as children join the "more" tray.
 */
export function PlayerRow({
  person: p,
  game,
  send,
  rank,
  teamName,
  children,
}: {
  person: Participant;
  game: GameHostState;
  send: Send;
  rank?: number;
  teamName?: string;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const trayId = useId();
  const score = (body: object) =>
    void send("score", { participantId: p.id, delta: 0, ...body });
  const eliminated = p.competitionStatus === "ELIMINATED";
  function scoreBySpeed() {
    const duration = (game.currentGame?.defaultDurationSec ?? 30) * 1000;
    const remaining = game.timer.endsAt
      ? Math.max(0, Date.parse(game.timer.endsAt) - Date.now())
      : 0;
    score({
      action: "auto",
      correct: true,
      timeMs: duration - remaining,
      maxPoints: 100,
    });
  }
  return (
    <li
      className={cx(
        "rounded-xl transition",
        open ? "bg-raised/60 ring-1 ring-line" : "hover:bg-white/[0.03]",
        eliminated && "opacity-70",
      )}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 p-2">
        {rank !== undefined && <Rank rank={rank} />}
        <PresenceAvatar person={p} />
        <div className="min-w-0 flex-1 basis-28">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold wrap-break-word">{p.firstName}</span>
            {eliminated && <Badge tone="danger">Eliminated</Badge>}
            {teamName && <Badge tone="brand">{teamName}</Badge>}
          </div>
          <div className="truncate text-sm text-muted">
            {[
              p.department,
              p.audienceScore ? `${p.audienceScore} audience` : "",
              p.connected ? "" : "Offline",
            ]
              .filter(Boolean)
              .join(" · ") || "\u00a0"}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="min-w-14 text-right font-display text-xl font-bold tabular-nums">
            {p.employeeScore}
            <span className="sr-only"> points</span>
          </span>
          <PointButtons
            name={p.firstName}
            onScore={(delta) => score({ delta })}
          />
          <MoreTray
            name={p.firstName}
            id={trayId}
            open={open}
            onToggle={() => setOpen(!open)}
          />
        </div>
      </div>
      {open && (
        <div
          id={trayId}
          className="grid gap-4 border-t border-line px-3 py-3 sm:grid-cols-2"
        >
          <ActionGroup label="Scoring">
            {game.state === "ROUND_ACTIVE" && (
              <Button onClick={scoreBySpeed}>Score by speed</Button>
            )}
            <Button
              onClick={() => score({ field: "audienceScore", delta: 10 })}
            >
              Audience +10
            </Button>
            <Button
              variant={eliminated ? "secondary" : "danger"}
              onClick={() =>
                score({ action: eliminated ? "reinstate" : "eliminate" })
              }
            >
              {eliminated ? "Bring back" : "Eliminate"}
            </Button>
          </ActionGroup>
          {children && <ActionGroup label="Profile">{children}</ActionGroup>}
        </div>
      )}
    </li>
  );
}

/** A guest: audience points only, profile actions in the tray. */
export function GuestRow({
  person: p,
  children,
}: {
  person: Participant;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const trayId = useId();
  return (
    <li
      className={cx(
        "rounded-xl transition",
        open ? "bg-raised/60 ring-1 ring-line" : "hover:bg-white/[0.03]",
      )}
    >
      <div className="flex items-center gap-3 p-2">
        <PresenceAvatar person={p} />
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">{p.firstName}</div>
          <div className="truncate text-sm text-muted">
            {p.audienceScore} audience points{p.connected ? "" : " · Offline"}
          </div>
        </div>
        <MoreTray
          name={p.firstName}
          id={trayId}
          open={open}
          onToggle={() => setOpen(!open)}
        />
      </div>
      {open && (
        <div id={trayId} className="border-t border-line px-3 py-3">
          <ActionGroup label="Profile">{children}</ActionGroup>
        </div>
      )}
    </li>
  );
}
