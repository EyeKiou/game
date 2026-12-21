import { Undo2 } from "lucide-react";
import type { ReactNode } from "react";
import {
  Avatar,
  Button,
  Card,
  Disclosure,
  EmptyState,
  List,
  ListRow,
  useConfirm,
} from "@/components/ui";
import type { Send } from "@/hooks/useHostRoom";
import type { GameHostState, Participant } from "@gameon/types";
import { PlayerRow, PointButtons } from "./PlayerRow";

/** Grouped by what the host has to do: approve first, then score, then guests. */
export function PlayersTab({
  game,
  people,
  sendGame,
  sendEvent,
}: {
  game: GameHostState;
  people: Participant[];
  sendGame: Send;
  sendEvent: Send;
}) {
  const act = (p: Participant, action: string, value?: string) =>
    void sendEvent(`participants/${p.id}/${action}`, { value });
  const { confirm, dialog } = useConfirm();
  const pending = people.filter((p) => p.status === "PENDING");
  const employees = people
    .filter((p) => p.status === "APPROVED" && p.category === "EMPLOYEE")
    .sort((a, b) => b.employeeScore - a.employeeScore);
  const guests = people.filter(
    (p) => p.status === "APPROVED" && p.category === "GUEST",
  );

  if (!people.length)
    return <EmptyState>Players appear here as they join.</EmptyState>;
  return (
    <div className="grid gap-5">
      {dialog}
      {pending.length > 0 && (
        <Card
          title="Waiting to join"
          action={
            pending.length > 1 && (
              <Button
                variant="primary"
                onClick={() => pending.forEach((p) => act(p, "approve"))}
              >
                Approve all {pending.length}
              </Button>
            )
          }
        >
          <List>
            {pending.map((p) => (
              <ListRow
                key={p.id}
                leading={<Avatar person={p} />}
                title={p.firstName}
                meta={p.department}
                actions={
                  <>
                    <Button
                      variant="quiet"
                      onClick={async () =>
                        (await confirm({
                          title: `Reject ${p.firstName}?`,
                          body: "They will not join the room.",
                          confirmLabel: "Reject",
                          danger: true,
                        })) && act(p, "reject")
                      }
                    >
                      Reject
                    </Button>
                    <Button onClick={() => act(p, "approve")}>Approve</Button>
                  </>
                }
              />
            ))}
          </List>
        </Card>
      )}
      {game.teams.length > 0 && (
        <Card
          title="Teams"
          hint={
            game.leaderboardVisible
              ? undefined
              : "Team points show while the leaderboard is on the TV."
          }
        >
          <List>
            {game.teams.map((team) => (
              <ListRow
                key={team.id}
                title={team.name}
                meta={`${team.participantIds.length} players${game.leaderboardVisible ? ` · ${team.score} points` : ""}`}
                actions={
                  <PointButtons
                    name={team.name}
                    onScore={(delta) =>
                      void sendGame("score", { teamId: team.id, delta })
                    }
                  />
                }
              />
            ))}
          </List>
        </Card>
      )}
      {employees.length > 0 && (
        <Card
          title="Players"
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
          <List>
            {employees.map((p) => (
              <PlayerRow key={p.id} person={p} game={game} send={sendGame}>
                <ProfileActions person={p} act={act} />
              </PlayerRow>
            ))}
          </List>
        </Card>
      )}
      {guests.length > 0 && (
        <Card title="Guests">
          <List>
            {guests.map((p) => (
              <ListRow
                key={p.id}
                leading={<Avatar person={p} />}
                title={p.firstName}
                meta={`${p.audienceScore} audience points${p.connected ? "" : " · Offline"}`}
              >
                <Disclosure label="More">
                  <div className="flex flex-wrap gap-2">
                    <ProfileActions person={p} act={act} />
                  </div>
                </Disclosure>
              </ListRow>
            ))}
          </List>
        </Card>
      )}
    </div>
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
        Make {other.toLowerCase()}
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
