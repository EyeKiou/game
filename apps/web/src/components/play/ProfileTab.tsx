import { Pencil } from "lucide-react";
import { useState } from "react";
import { Avatar, Badge, Button, Card, Notice } from "@/components/ui";
import type { ProfileChanges } from "@/hooks/usePlayerRoom";
import type { copy, Lang } from "@/lib/i18n";
import type { GamePlayerState, Participant } from "@gameon/types";
import { ProfileForm } from "./ProfileForm";

/** What the room knows about this player, and the form to change it. */
export function ProfileTab({
  person,
  game,
  t,
  onSave,
}: {
  person: Participant;
  game: GamePlayerState | null;
  t: (typeof copy)[Lang];
  onSave: (changes: ProfileChanges) => Promise<void>;
}) {
  const [mode, setMode] = useState<"view" | "edit" | "saved">("view");
  if (mode === "edit")
    return (
      <ProfileForm
        person={person}
        t={t}
        onSave={(changes) => onSave(changes).then(() => setMode("saved"))}
        onCancel={() => setMode("view")}
      />
    );

  const employee = person.category === "EMPLOYEE";
  const pending = person.status === "PENDING";
  const details = [
    [t.playingAs, employee ? t.employee : t.guest],
    [t.department, person.department],
    [t.language, person.language === "el" ? "Ελληνικά" : "English"],
    [t.team, game?.team?.name],
    [t.pointsTitle, employee && game ? String(game.personalScore) : ""],
  ].filter(([, value]) => value);
  return (
    <Card>
      <div className="grid justify-items-center gap-3 text-center">
        <div className="w-32">
          <Avatar person={person} size="fill" />
        </div>
        <h1 className="max-w-full text-3xl wrap-break-word">
          {person.firstName}
        </h1>
        <Badge tone={pending ? "warning" : "success"}>
          {pending ? t.pending : t.approved}
        </Badge>
      </div>
      <dl className="divide-y divide-line/60">
        {details.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-3">
            <dt className="text-muted">{label}</dt>
            <dd className="text-right font-semibold wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      {mode === "saved" && <Notice title={t.profileSaved} />}
      <Button size="lg" block onClick={() => setMode("edit")}>
        <Pencil size={18} aria-hidden />
        {t.editProfile}
      </Button>
    </Card>
  );
}
