import {
  Button,
  ButtonLink,
  Card,
  Disclosure,
  Field,
  Input,
} from "@/components/ui";
import { copy } from "@/lib/i18n";
import { accountSession, hostSession } from "@/lib/session";
import { AccountForm } from "./AccountForm";

/** Shown when this device cannot open the room yet, with the reason. */
export function HostLogin({
  code,
  message,
}: {
  code: string;
  message: string;
}) {
  return (
    <Card title="Host dashboard">
      <p role="alert">{message}</p>
      {accountSession.token() ? (
        <ButtonLink href="/" variant="primary" size="lg">
          Go to my rooms
        </ButtonLink>
      ) : (
        <AccountForm
          t={copy.en}
          initialMode="login"
          onDone={() => window.location.reload()}
        />
      )}
      <Disclosure label="Use a host token instead">
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            hostSession.save(
              code,
              String(new FormData(e.currentTarget).get("token")).trim(),
            );
            window.location.reload();
          }}
        >
          <Field label="Host token">
            <Input
              name="token"
              required
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
            />
          </Field>
          <Button type="submit">Open dashboard</Button>
        </form>
      </Disclosure>
    </Card>
  );
}
