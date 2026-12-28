import { Check, Plus, Search, Undo2, UserRoundX, X } from "lucide-react";
import { type ReactNode, useDeferredValue, useState } from "react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Segmented,
  useConfirm,
} from "@/components/ui";
import type { Send } from "@/hooks/useHostRoom";
import { cx } from "@/lib/cx";
import type { GameHostState, Participant } from "@gameon/types";
import { usePictureUploader } from "@/hooks/usePictureUploader";
import { GuestRow, PlayerRow, PresenceAvatar } from "./PlayerRow";
import { ResultsCard } from "./ResultsCard";
import { UploadPictureContext } from "./QuestionForm";
import { NewTeamCard, TeamCard } from "./TeamCard";

/** Same limit as the server. */
const MAX_TEAMS = 12;

type Filter = "players" | "guests" | "all";

/** Grouped by what the host has to do: approve first, then score, then guests. */
export function PlayersTab({
  code,
  token,
  game,
  people,
  sendGame,
  sendEvent,
}: {
  code: string;
  token: string;
  game: GameHostState;
  people: Participant[];
  sendGame: Send;
  sendEvent: Send;
}) {
  const act = (p: Participant, action: string, value?: string) =>
    void sendEvent(`participants/${p.id}/${action}`, { value });
  const { confirm, dialog } = useConfirm();
  const uploadPicture = usePictureUploader(code, token);
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const words = useDeferredValue(query).trim().toLocaleLowerCase();

  const pending = people.filter((p) => p.status === "PENDING");
  const approved = people.filter((p) => p.status === "APPROVED");
  // Ranks come from the full list, so searching never renumbers anyone.
  const employees = approved
    .filter((p) => p.category === "EMPLOYEE")
    .sort((a, b) => b.employeeScore - a.employeeScore);
  const rankOf = new Map(employees.map((p, i) => [p.id, i + 1]));
  const guests = approved.filter((p) => p.category === "GUEST");
  const online = approved.filter((p) => p.connected).length;
  const teamOf = new Map(
    game.teams.flatMap((t) =>
      t.participantIds.map((id) => [id, t.name] as const),
    ),
  );

  const matches = (p: Participant) =>
    !words ||
    p.firstName.toLocaleLowerCase().includes(words) ||
    p.department.toLocaleLowerCase().includes(words);
  const shownEmployees = filter === "guests" ? [] : employees.filter(matches);
  const shownGuests = filter === "players" ? [] : guests.filter(matches);

  if (!people.length)
    return (
      <EmptyState>
        Players appear here as they join. Show the QR code on the TV to let them
        in.
      </EmptyState>
    );

  return (
    <div className="grid gap-5">
      {dialog}

      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat
          label="Online"
          value={`${online}/${approved.length}`}
          tone="success"
        />
        <Stat label="Players" value={employees.length} />
        <Stat label="Guests" value={guests.length} />
        <Stat
          label="Waiting"
          value={pending.length}
          tone={pending.length ? "warning" : undefined}
        />
      </dl>

      {pending.length > 0 && (
        <Card
          className="ring-warning/40"
          title={
            <span className="flex items-center gap-2">
              Waiting to join <Badge tone="warning">{pending.length}</Badge>
            </span>
          }
          hint="Approve people you expect. Rejected people cannot join this room."
          action={
            pending.length > 1 && (
              <Button
                variant="primary"
                onClick={() => pending.forEach((p) => act(p, "approve"))}
              >
                <Check size={16} aria-hidden /> Approve all
              </Button>
            )
          }
        >
          <ul className="grid gap-2 sm:grid-cols-2">
            {pending.map((p) => (
              <li
                key={p.id}
                className="flex items-center gap-3 rounded-xl bg-raised/60 p-2 ring-1 ring-line"
              >
                <PresenceAvatar person={p} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{p.firstName}</div>
                  <div className="truncate text-sm text-muted">
                    {[p.department, p.category === "GUEST" ? "Guest" : "Player"]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`Reject ${p.firstName}`}
                  title="Reject"
                  onClick={async () =>
                    (await confirm({
                      title: `Reject ${p.firstName}?`,
                      body: "They will not join the room.",
                      confirmLabel: "Reject",
                      danger: true,
                    })) && act(p, "reject")
                  }
                  className="grid size-11 shrink-0 place-items-center rounded-xl text-muted transition hover:bg-danger/10 hover:text-danger"
                >
                  <X size={18} aria-hidden />
                </button>
                <Button variant="primary" onClick={() => act(p, "approve")}>
                  Approve
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {(game.teams.length > 0 || employees.length > 0) && (
        <Card
          title="Teams"
          hint={
            !game.teams.length
              ? "Teams are made when you pick contestants in Teams mode, or make your own here."
              : game.leaderboardVisible
                ? undefined
                : "Team points show while the leaderboard is on the TV."
          }
          action={
            !creating &&
            game.teams.length < MAX_TEAMS && (
              <Button onClick={() => setCreating(true)}>
                <Plus size={16} aria-hidden /> New team
              </Button>
            )
          }
        >
          {(game.teams.length > 0 || creating) && (
            <UploadPictureContext value={uploadPicture}>
              <ul className="grid gap-3 lg:grid-cols-2">
                {game.teams.map((team) => (
                  <TeamCard
                    key={team.id}
                    team={team}
                    teams={game.teams}
                    players={employees}
                    showScore={game.leaderboardVisible}
                    send={sendGame}
                  />
                ))}
                {creating && (
                  <NewTeamCard
                    teams={game.teams}
                    players={employees}
                    send={sendGame}
                    onDone={() => setCreating(false)}
                  />
                )}
              </ul>
            </UploadPictureContext>
          )}
        </Card>
      )}

      {(employees.length > 0 || guests.length > 0) && (
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
          <label className="relative block">
            <span className="sr-only">Search people</span>
            <Search
              size={18}
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted"
            />
            <Input
              type="search"
              placeholder="Search by name or department…"
              autoComplete="off"
              className="pl-11"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <Segmented
            label="Show"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "All" },
              { value: "players", label: `Players ${employees.length}` },
              { value: "guests", label: `Guests ${guests.length}` },
            ]}
          />
        </div>
      )}

      {employees.length > 0 && filter !== "guests" && (
        <Card
          title="Players"
          hint="Ranked by points. Use ⋯ for audience points, eliminations and profile changes."
          action={
            <Button
              variant="quiet"
              onClick={() =>
                void sendGame("score", { action: "undo", delta: 0 })
              }
            >
              <Undo2 size={18} aria-hidden /> Undo last score
            </Button>
          }
        >
          {shownEmployees.length ? (
            <ul className="grid gap-1">
              {shownEmployees.map((p) => (
                <PlayerRow
                  key={p.id}
                  person={p}
                  game={game}
                  send={sendGame}
                  rank={rankOf.get(p.id)}
                  teamName={teamOf.get(p.id)}
                >
                  <ProfileActions person={p} act={act} />
                </PlayerRow>
              ))}
            </ul>
          ) : (
            <NoMatch />
          )}
        </Card>
      )}

      {game.results?.length > 0 && <ResultsCard results={game.results} />}

      {guests.length > 0 && filter !== "players" && (
        <Card
          title="Guests"
          hint="Audience members, scored with audience points."
        >
          {shownGuests.length ? (
            <ul className="grid gap-1 md:grid-cols-2">
              {shownGuests.map((p) => (
                <GuestRow key={p.id} person={p}>
                  <ProfileActions person={p} act={act} />
                </GuestRow>
              ))}
            </ul>
          ) : (
            <NoMatch />
          )}
        </Card>
      )}
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: ReactNode;
  tone?: "success" | "warning";
}) {
  return (
    <div className="rounded-xl bg-panel px-4 py-3 ring-1 ring-white/[0.06]">
      <dt className="flex items-center gap-2 text-sm text-muted">
        {tone && (
          <span
            aria-hidden
            className={cx(
              "size-2 rounded-full",
              tone === "success" ? "bg-success" : "bg-warning",
            )}
          />
        )}
        {label}
      </dt>
      <dd className="mt-1 font-display text-2xl font-bold tabular-nums">
        {value}
      </dd>
    </div>
  );
}

function NoMatch() {
  return (
    <p className="flex items-center gap-2 py-4 text-sm text-muted">
      <UserRoundX size={16} aria-hidden /> No one matches your search.
    </p>
  );
}

function ProfileActions({
  person: p,
  act,
}: {
  person: Participant;
  act: (p: Participant, action: string, value?: string) => void;
}): ReactNode {
  const other = p.category === "EMPLOYEE" ? "GUEST" : "EMPLOYEE";
  const { confirm, prompt, dialog } = useConfirm();
  return (
    <>
      {dialog}
      <Button
        onClick={async () => {
          const name = await prompt({
            title: `Rename ${p.firstName}`,
            body: "This is the name shown on the TV and the player's phone.",
            label: "New name",
            initial: p.firstName,
            maxLength: 32,
            confirmLabel: "Save name",
          });
          if (name && name !== p.firstName) act(p, "name", name);
        }}
      >
        Edit name
      </Button>
      <Button onClick={() => act(p, "category", other)}>
        Make {other === "GUEST" ? "guest" : "player"}
      </Button>
      {p.photoUrl && (
        <Button
          onClick={async () =>
            (await confirm({
              title: `Delete ${p.firstName}'s photo?`,
              body: "Their selfie is deleted. This cannot be undone.",
              confirmLabel: "Delete photo",
              danger: true,
            })) && act(p, "delete-photo")
          }
        >
          Delete photo
        </Button>
      )}
      <Button
        variant="danger"
        onClick={async () =>
          (await confirm({
            title: `Remove ${p.firstName}?`,
            body: "They leave the room and their phone is disconnected.",
            confirmLabel: "Remove player",
            danger: true,
          })) && act(p, "kick")
        }
      >
        Remove from room
      </Button>
    </>
  );
}
