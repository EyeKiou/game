import { FormEvent, useState } from "react";
import {
  Button,
  Card,
  ErrorText,
  Field,
  Input,
  Segmented,
} from "@/components/ui";
import type { ProfileChanges } from "@/hooks/usePlayerRoom";
import { errorMessage, SOCKET } from "@/lib/api";
import type { copy, Lang } from "@/lib/i18n";
import type { Participant } from "@gameon/types";
import { LookPicker } from "./LookPicker";

export function ProfileForm({
  person,
  t,
  onSave,
  onCancel,
}: {
  person: Participant;
  t: (typeof copy)[Lang];
  onSave: (changes: ProfileChanges) => Promise<void>;
  onCancel: () => void;
}) {
  const [savedPhoto] = useState(
    person.photoUrl ? `${SOCKET}${person.photoUrl}` : "",
  );
  const [photo, setPhoto] = useState(savedPhoto);
  const [firstName, setFirstName] = useState(person.firstName);
  const [department, setDepartment] = useState(person.department);
  const [language, setLanguage] = useState(person.language);
  const [avatar, setAvatar] = useState(person.avatar);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await onSave({
        firstName,
        department,
        language,
        avatar,
        photoData: photo === savedPhoto ? undefined : photo || null,
      });
    } catch (err) {
      setError(errorMessage(err, t.sendFailed));
      setBusy(false);
    }
  }

  return (
    <Card title={t.editProfile}>
      <form className="grid gap-5" onSubmit={submit}>
        <Field label={t.firstName}>
          <Input
            name="firstName"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            required
            maxLength={32}
            autoComplete="given-name"
          />
        </Field>
        <Field label={t.department} hint={t.optional}>
          <Input
            name="department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            maxLength={60}
            autoComplete="organization"
          />
        </Field>
        <Field label={t.language} group>
          <Segmented
            label={t.language}
            value={language}
            onChange={setLanguage}
            options={[
              { value: "en", label: "English" },
              { value: "el", label: "Ελληνικά" },
            ]}
          />
        </Field>
        <LookPicker
          t={t}
          avatar={avatar}
          photo={photo}
          onAvatar={setAvatar}
          onPhoto={setPhoto}
          onError={setError}
        />
        <ErrorText>{error}</ErrorText>
        <div className="grid grid-cols-2 gap-3">
          <Button size="lg" disabled={busy} onClick={onCancel}>
            {t.cancel}
          </Button>
          <Button type="submit" variant="primary" size="lg" disabled={busy}>
            {busy ? t.saving : t.save}
          </Button>
        </div>
      </form>
    </Card>
  );
}
