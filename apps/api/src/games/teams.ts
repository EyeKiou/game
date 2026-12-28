import { isPictureLink } from "./gameLooks";

export type Team = {
  id: string;
  name: string;
  /** An emoji, a picture uploaded to this room, or an http(s) link. */
  image?: string;
  participantIds: string[];
  score: number;
};

export type TeamEdit = {
  name?: string;
  /** "" removes the picture. */
  image?: string;
  participantIds?: string[];
};

export const MAX_TEAM_NAME = 32;
const MAX_EMOJI = 16;

/**
 * Checks a host's change to one team. `eligible` is everyone who may be on a team.
 * Throws with a message for the host on bad input.
 */
export function parseTeamEdit(
  input: unknown,
  code: string,
  eligible: Set<string>,
): TeamEdit {
  if (!input || typeof input !== "object") throw new Error("Nothing to change");
  const v = input as Record<string, unknown>;
  const edit: TeamEdit = {};
  if (v.name !== undefined) {
    if (typeof v.name !== "string") throw new Error("Team name must be text");
    const name = v.name.trim();
    if (!name) throw new Error("Give the team a name");
    if (name.length > MAX_TEAM_NAME)
      throw new Error(`Keep the team name under ${MAX_TEAM_NAME} characters`);
    edit.name = name;
  }
  if (v.image !== undefined) {
    if (typeof v.image !== "string")
      throw new Error("Team picture must be text");
    const image = v.image.trim();
    const emoji =
      image.length <= MAX_EMOJI && !/[\s<>"'/\\]|^[a-z0-9]+$/i.test(image);
    if (image && !emoji && !isPictureLink(image, code))
      throw new Error(
        "Team picture must be an emoji, an uploaded picture or an http(s) link",
      );
    edit.image = image;
  }
  if (v.participantIds !== undefined) {
    if (
      !Array.isArray(v.participantIds) ||
      v.participantIds.some((id) => typeof id !== "string")
    )
      throw new Error("Members must be a list of players");
    const ids = [...new Set(v.participantIds as string[])];
    if (ids.some((id) => !eligible.has(id)))
      throw new Error("Only approved players can join a team");
    edit.participantIds = ids;
  }
  return edit;
}

/**
 * Applies the edit to one team. Players moved in leave their old team; nobody is on two.
 * Returns the new teams and the team each affected player now belongs to (undefined: none).
 */
export function applyTeamEdit(teams: Team[], teamId: string, edit: TeamEdit) {
  const target = teams.find((t) => t.id === teamId);
  if (!target) throw new Error("Team not found");
  const moved = new Map<string, string | undefined>();
  let next = teams;
  if (edit.participantIds) {
    const members = new Set(edit.participantIds);
    for (const id of target.participantIds)
      if (!members.has(id)) moved.set(id, undefined);
    for (const id of members)
      if (!target.participantIds.includes(id)) moved.set(id, teamId);
    next = teams.map((t) =>
      t.id === teamId
        ? { ...t, participantIds: edit.participantIds! }
        : {
            ...t,
            participantIds: t.participantIds.filter((id) => !members.has(id)),
          },
    );
  }
  next = next.map((t) => {
    if (t.id !== teamId) return t;
    const updated: Team = {
      ...t,
      ...(edit.name !== undefined && { name: edit.name }),
    };
    if (edit.image !== undefined) {
      if (edit.image) updated.image = edit.image;
      else delete updated.image;
    }
    return updated;
  });
  return { teams: next, moved };
}

/** Undo brings back the scores only, so later renames and member changes stay. */
export function restoreTeamScores(current: Team[], saved: Team[]): Team[] {
  const scores = new Map(saved.map((t) => [t.id, t.score]));
  return current.map((t) => ({ ...t, score: scores.get(t.id) ?? t.score }));
}

export const MAX_TEAMS = 12;

/** "Team 3", or the next number not already taken. */
export function nextTeamName(teams: Team[]) {
  let n = teams.length + 1;
  while (teams.some((t) => t.name === `Team ${n}`)) n++;
  return `Team ${n}`;
}

/** Adds a team, with any members moved over from their old teams. */
export function createTeam(teams: Team[], id: string, edit: TeamEdit) {
  if (teams.length >= MAX_TEAMS)
    throw new Error(`A room can have up to ${MAX_TEAMS} teams`);
  const name = edit.name ?? nextTeamName(teams);
  const team: Team = { id, name, participantIds: [], score: 0 };
  return applyTeamEdit([...teams, team], id, { ...edit, name });
}

/** Removes a team; its members are left without one. */
export function removeTeam(teams: Team[], teamId: string) {
  const target = teams.find((t) => t.id === teamId);
  if (!target) throw new Error("Team not found");
  const moved = new Map<string, string | undefined>(
    target.participantIds.map((id) => [id, undefined]),
  );
  return { teams: teams.filter((t) => t.id !== teamId), moved };
}
