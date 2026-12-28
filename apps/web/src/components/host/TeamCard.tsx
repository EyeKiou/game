import { Pencil, Search, Trash2 } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { OptionPicture } from "@/components/games/MultipleChoicePad";
import {
  Avatar,
  Badge,
  Button,
  ErrorText,
  Input,
  useConfirm,
} from "@/components/ui";
import type { Send } from "@/hooks/useHostRoom";
import { cx } from "@/lib/cx";
import type { GameHostState, Participant } from "@gameon/types";
import { PointButtons } from "./PlayerRow";
import { PictureField } from "./QuestionForm";

type Team = GameHostState["teams"][number];

const MAX_NAME = 32;

/** The team's picture, or its first letter when it has none. */
export function TeamPicture({
  team,
  className = "size-12 text-2xl",
}: {
  team: Pick<Team, "name" | "image">;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cx(
        "grid shrink-0 place-items-center overflow-hidden rounded-xl bg-premium font-display font-bold ring-1 ring-line",
        className,
      )}
    >
      {team.image ? (
        <OptionPicture image={team.image} className="size-full" />
      ) : (
        team.name.trim().slice(0, 1).toUpperCase()
      )}
    </span>
  );
}

/** Up to five faces, then "+n". */
function AvatarStack({ people }: { people: Participant[] }) {
  if (!people.length)
    return <span className="text-sm text-muted">No players yet</span>;
  const shown = people.slice(0, 5);
  return (
    <span
      className="flex items-center"
      aria-label={people.map((p) => p.firstName).join(", ")}
    >
      {shown.map((p) => (
        <span
          key={p.id}
          className="-ml-2 rounded-xl ring-2 ring-raised first:ml-0"
        >
          <Avatar person={p} />
        </span>
      ))}
      {people.length > shown.length && (
        <span className="-ml-2 grid size-11 place-items-center rounded-xl bg-canvas text-sm font-semibold text-muted ring-2 ring-raised">
          +{people.length - shown.length}
        </span>
      )}
    </span>
  );
}

/** One team: picture, name, score and members, with an editor behind "Edit". */
export function TeamCard({
  team,
  teams,
  players,
  showScore,
  send,
}: {
  team: Team;
  teams: Team[];
  /** Everyone who may be on a team: approved players. */
  players: Participant[];
  showScore: boolean;
  send: Send;
}) {
  const [editing, setEditing] = useState(false);
  const byId = new Map(players.map((p) => [p.id, p]));
  const members = team.participantIds
    .map((id) => byId.get(id))
    .filter((p): p is Participant => !!p);
  return (
    <li
      className={cx(
        "grid gap-4 rounded-xl bg-raised/60 p-4 ring-1",
        editing ? "ring-brand/50" : "ring-line",
      )}
    >
      <div className="flex items-start gap-3">
        <TeamPicture team={team} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base">{team.name}</h3>
          <p className="text-sm text-muted">
            {members.length} {members.length === 1 ? "player" : "players"}
          </p>
        </div>
        {showScore && (
          <span className="font-display text-2xl font-bold tabular-nums">
            {team.score}
            <span className="sr-only"> points</span>
          </span>
        )}
      </div>
      {editing ? (
        <TeamEditor
          team={team}
          teams={teams}
          players={players}
          send={send}
          onDone={() => setEditing(false)}
        />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <AvatarStack people={members} />
          <div className="flex items-center gap-2">
            <Button
              variant="quiet"
              aria-label={`Edit ${team.name}`}
              onClick={() => setEditing(true)}
            >
              <Pencil size={16} aria-hidden /> Edit
            </Button>
            <PointButtons
              name={team.name}
              onScore={(delta) =>
                void send("score", { teamId: team.id, delta })
              }
            />
          </div>
        </div>
      )}
    </li>
  );
}

/** Name, picture and a tick list of members. Ticking someone from another team moves them. */
/** A team that does not exist yet, edited in place until it is created. */
export function NewTeamCard({
  teams,
  players,
  send,
  onDone,
}: {
  teams: Team[];
  players: Participant[];
  send: Send;
  onDone: () => void;
}) {
  const [draft] = useState<Team>(() => ({
    id: "",
    name: nextTeamName(teams),
    participantIds: [],
    score: 0,
  }));
  return (
    <li className="grid gap-4 rounded-xl bg-raised/60 p-4 ring-1 ring-brand/50">
      <div className="flex items-center gap-3">
        <TeamPicture team={draft} />
        <h3 className="text-base">New team</h3>
      </div>
      <TeamEditor
        team={draft}
        isNew
        teams={teams}
        players={players}
        send={send}
        onDone={onDone}
      />
    </li>
  );
}

/** "Team 3", or the next number not already taken (the server picks the same way). */
function nextTeamName(teams: Team[]) {
  let n = teams.length + 1;
  while (teams.some((t) => t.name === `Team ${n}`)) n++;
  return `Team ${n}`;
}

function TeamEditor({
  team,
  isNew,
  teams,
  players,
  send,
  onDone,
}: {
  team: Team;
  isNew?: boolean;
  teams: Team[];
  players: Participant[];
  send: Send;
  onDone: () => void;
}) {
  const { confirm, dialog } = useConfirm();
  const nameId = useId();
  const [name, setName] = useState(team.name);
  const [image, setImage] = useState(team.image ?? "");
  const [members, setMembers] = useState(() => new Set(team.participantIds));
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const teamOf = useMemo(
    () =>
      new Map(
        teams.flatMap((t) => t.participantIds.map((id) => [id, t] as const)),
      ),
    [teams],
  );
  // Current members first, then players without a team, then those in other teams.
  const order = (p: Participant) =>
    team.participantIds.includes(p.id) ? 0 : teamOf.has(p.id) ? 2 : 1;
  const words = query.trim().toLocaleLowerCase();
  const listed = players
    .filter(
      (p) =>
        !words ||
        p.firstName.toLocaleLowerCase().includes(words) ||
        p.department.toLocaleLowerCase().includes(words),
    )
    .sort(
      (a, b) => order(a) - order(b) || a.firstName.localeCompare(b.firstName),
    );
  const moving = [...members].filter((id) => {
    const other = teamOf.get(id);
    return other && other.id !== team.id;
  }).length;

  function toggle(id: string) {
    setMembers((set) => {
      const next = new Set(set);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function save() {
    if (!name.trim()) return setError("Give the team a name.");
    setError("");
    setSaving(true);
    const body = {
      name: name.trim(),
      image: image.trim(),
      participantIds: [...members],
    };
    const ok = isNew
      ? await send("teams", body)
      : await send(`teams/${team.id}`, body, "PUT");
    setSaving(false);
    if (ok) onDone();
    else setError("Could not save the team. Please try again.");
  }

  async function remove() {
    const count = team.participantIds.length;
    if (
      !(await confirm({
        title: `Delete ${team.name}?`,
        body: count
          ? `Its ${count} ${count === 1 ? "player is" : "players are"} left without a team, and its points are lost.`
          : "Its points are lost.",
        confirmLabel: "Delete team",
        danger: true,
      }))
    )
      return;
    setSaving(true);
    const ok = await send(`teams/${team.id}`, undefined, "DELETE");
    setSaving(false);
    if (ok) onDone();
  }

  return (
    <div className="grid gap-5 border-t border-line pt-4">
      {dialog}
      <div className="grid gap-1.5">
        <label htmlFor={nameId} className="text-sm font-semibold">
          Team name
        </label>
        <Input
          id={nameId}
          value={name}
          maxLength={MAX_NAME}
          autoComplete="off"
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <PictureField label="Team picture" value={image} onChange={setImage} />

      <fieldset className="grid gap-2">
        <legend className="mb-1.5 flex w-full flex-wrap items-baseline justify-between gap-2">
          <span className="text-sm font-semibold">
            Members{" "}
            <span className="font-normal text-muted">
              ({members.size} selected)
            </span>
          </span>
        </legend>
        {players.length > 6 && (
          <label className="relative block">
            <span className="sr-only">Search players</span>
            <Search
              size={16}
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted"
            />
            <Input
              type="search"
              placeholder="Search players…"
              className="pl-10"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        )}
        {listed.length ? (
          <ul className="grid max-h-80 gap-1 overflow-y-auto overscroll-contain pr-1">
            {listed.map((p) => {
              const other = teamOf.get(p.id);
              const elsewhere = other && other.id !== team.id;
              const checked = members.has(p.id);
              return (
                <li key={p.id}>
                  <label
                    className={cx(
                      "flex min-h-14 cursor-pointer items-center gap-3 rounded-xl px-2 py-1.5 transition",
                      checked
                        ? "bg-brand/10 ring-1 ring-brand/40"
                        : "hover:bg-white/[0.04]",
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(p.id)}
                      className="size-5 shrink-0 accent-[#7856ff]"
                    />
                    <Avatar person={p} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">
                        {p.firstName}
                      </span>
                      {p.department && (
                        <span className="block truncate text-sm text-muted">
                          {p.department}
                        </span>
                      )}
                    </span>
                    {elsewhere && (
                      <Badge tone={checked ? "warning" : "neutral"}>
                        {checked ? `Moves from ${other.name}` : other.name}
                      </Badge>
                    )}
                  </label>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="py-3 text-sm text-muted">No players match.</p>
        )}
      </fieldset>

      {moving > 0 && (
        <p className="text-sm text-warning">
          {moving} {moving === 1 ? "player moves" : "players move"} here from
          another team.
        </p>
      )}
      <ErrorText>{error}</ErrorText>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          disabled={saving}
          aria-busy={saving}
          onClick={() => void save()}
        >
          {saving ? "Saving…" : isNew ? "Create team" : "Save team"}
        </Button>
        <Button variant="quiet" disabled={saving} onClick={onDone}>
          Cancel
        </Button>
        {!isNew && (
          <Button
            variant="danger"
            className="ml-auto"
            disabled={saving}
            onClick={() => void remove()}
          >
            <Trash2 size={16} aria-hidden /> Delete team
          </Button>
        )}
      </div>
    </div>
  );
}
