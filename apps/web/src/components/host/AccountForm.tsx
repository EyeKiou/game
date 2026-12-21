import { type FormEvent, useState } from "react";
import { Button, ErrorText, Field, Input, Segmented } from "@/components/ui";
import { enter } from "@/lib/account";
import { errorMessage } from "@/lib/api";
import type { copy, Lang } from "@/lib/i18n";

export function AccountForm({
  t,
  initialMode,
  onDone,
}: {
  t: (typeof copy)[Lang];
  initialMode: "signup" | "login";
  onDone: () => void;
}) {
  const [mode, setMode] = useState(initialMode);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isNew = mode === "signup";

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError("");
    setBusy(true);
    try {
      await enter(
        mode,
        String(form.get("email")),
        String(form.get("password")),
      );
      onDone();
    } catch (err) {
      setError(errorMessage(err, t.sendFailed));
      setBusy(false);
    }
  }

  return (
    <form className="grid gap-4" onSubmit={submit}>
      <Segmented
        label={t.hostAccount}
        value={mode}
        onChange={(next) => {
          setMode(next);
          setError("");
        }}
        options={[
          { value: "signup", label: t.signup },
          { value: "login", label: t.login },
        ]}
      />
      <Field label={t.email}>
        <Input
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="username"
          spellCheck={false}
        />
      </Field>
      <Field label={t.password} hint={isNew ? t.passwordHint : undefined}>
        <Input
          name="password"
          type="password"
          required
          minLength={isNew ? 8 : undefined}
          maxLength={200}
          autoComplete={isNew ? "new-password" : "current-password"}
        />
      </Field>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" size="lg" disabled={busy}>
        {busy ? t.pleaseWait : isNew ? t.signup : t.login}
      </Button>
    </form>
  );
}
