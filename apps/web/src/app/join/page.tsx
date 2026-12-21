"use client";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { avatars, LookPicker } from "@/components/play/LookPicker";
import {
  Button,
  Card,
  CodeInput,
  ErrorText,
  Field,
  Input,
  LanguageSwitch,
  Page,
  Segmented,
} from "@/components/ui";
import { errorMessage, request } from "@/lib/api";
import { copy, Lang } from "@/lib/i18n";
import { playerSession } from "@/lib/session";
import type { Participant, ParticipantCategory } from "@gameon/types";

/** Signs back in with the saved session. Returns false if this phone has to join again. */
async function rejoin(code: string) {
  const token = playerSession.token(code);
  if (!token) return false;
  try {
    const { participant } = await request<{ participant: Participant }>(
      `/events/${code}/reconnect`,
      {
        method: "POST",
        body: JSON.stringify({ token }),
      },
    );
    playerSession.save(code, participant);
    return true;
  } catch {
    playerSession.clear(code);
    return false;
  }
}

export default function JoinPage() {
  const router = useRouter();
  const [lang, setLang] = useState<Lang>("en");
  const [code, setCode] = useState("");
  const [firstName, setFirstName] = useState("");
  const [department, setDepartment] = useState("");
  const [category, setCategory] = useState<ParticipantCategory>("EMPLOYEE");
  const [avatar, setAvatar] = useState(avatars[0]!);
  const [photo, setPhoto] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const t = copy[lang];

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    setCode((query.get("code") ?? "").toUpperCase());
    if (query.get("lang") === "el") setLang("el");
    // A random start keeps the TV from filling up with the same avatar.
    setAvatar(avatars[Math.floor(Math.random() * avatars.length)]!);
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (code.length !== 6) return setError(t.codeError);
    setError("");
    setBusy(true);
    try {
      if (!(await rejoin(code))) {
        const joined = await request<{
          participant: Participant;
          sessionToken: string;
        }>(`/events/${code}/join`, {
          method: "POST",
          body: JSON.stringify({
            firstName,
            department,
            language: lang,
            category,
            avatar,
            photoData: photo || undefined,
          }),
        });
        playerSession.save(code, joined.participant, joined.sessionToken);
      }
      router.push(`/play/${code}`);
    } catch (err) {
      setError(errorMessage(err, "Could not join room"));
      setBusy(false);
    }
  }

  return (
    <Page
      width="phone"
      aside={<LanguageSwitch lang={lang} onChange={setLang} />}
    >
      <Card>
        <h1 className="text-3xl">{t.join}</h1>
        <form className="grid gap-5" onSubmit={submit}>
          <Field label={t.code}>
            <CodeInput
              name="code"
              value={code}
              onChange={(e) =>
                setCode(
                  e.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, "")
                    .slice(0, 6),
                )
              }
            />
          </Field>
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
          <Field label={t.category} group>
            <Segmented
              label={t.category}
              value={category}
              onChange={setCategory}
              options={[
                { value: "EMPLOYEE", label: t.employee },
                { value: "GUEST", label: t.guest },
              ]}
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
          <LookPicker
            t={t}
            avatar={avatar}
            photo={photo}
            onAvatar={setAvatar}
            onPhoto={setPhoto}
            onError={setError}
          />
          <ErrorText>{error}</ErrorText>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={busy}
            aria-busy={busy}
          >
            {busy ? t.joining : t.submit}
          </Button>
        </form>
      </Card>
    </Page>
  );
}
