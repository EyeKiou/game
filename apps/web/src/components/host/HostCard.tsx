import { useRouter } from "next/navigation";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import {
  Button,
  ButtonLink,
  Card,
  EmptyState,
  ErrorText,
  Field,
  Input,
  List,
  ListRow,
  RoomCode,
  useConfirm,
} from "@/components/ui";
import { accountRequest, type HostRoom, logout } from "@/lib/account";
import { errorMessage } from "@/lib/api";
import type { copy, Lang } from "@/lib/i18n";
import { accountSession } from "@/lib/session";
import { AccountForm } from "./AccountForm";

type Account = { email: string; rooms: HostRoom[] };

/** Hosting on the home page: log in, then create a room or reopen a saved one. */
export function HostCard({ t, lang }: { t: (typeof copy)[Lang]; lang: Lang }) {
  const router = useRouter();
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [account, setAccount] = useState<Account | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { confirm, dialog } = useConfirm();

  /** An action that returns true is leaving the page, so the buttons stay off. */
  const run = useCallback(async (action: () => Promise<boolean | void>) => {
    setError("");
    setBusy(true);
    try {
      if (await action()) return;
    } catch (err) {
      setError(errorMessage(err, "Something went wrong"));
    }
    setLoggedIn(!!accountSession.token());
    setBusy(false);
  }, []);
  const load = useCallback(
    () =>
      run(async () => {
        if (accountSession.token())
          setAccount(await accountRequest<Account>("/accounts/rooms"));
      }),
    [run],
  );
  useEffect(() => void load(), [load]);

  function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const title = new FormData(e.currentTarget).get("title");
    void run(async () => {
      const room = await accountRequest<{ roomCode: string }>("/events", {
        method: "POST",
        body: JSON.stringify({ title }),
      });
      router.push(`/host/${room.roomCode}`);
      return true;
    });
  }
  async function remove(room: HostRoom) {
    const ok = await confirm({
      title: `${t.deleteRoom} “${room.title}”?`,
      body: t.confirmDelete,
      confirmLabel: t.deleteRoom,
      cancelLabel: t.cancel,
      danger: true,
    });
    if (!ok) return;
    void run(async () => {
      await accountRequest(`/accounts/rooms/${room.roomCode}`, {
        method: "DELETE",
      });
      await load();
    });
  }

  if (loggedIn === null)
    return (
      <Card title={t.hostAccount}>
        <p className="text-muted" role="status">
          {t.pleaseWait}
        </p>
      </Card>
    );
  if (!loggedIn)
    return (
      <Card title={t.hostAccount} hint={t.hostAccountHint}>
        <ErrorText>{error}</ErrorText>
        <AccountForm t={t} initialMode="signup" onDone={() => void load()} />
      </Card>
    );
  return (
    <div className="grid gap-5">
      {dialog}
      <Card title={t.create} hint={t.hostHint}>
        <form className="grid gap-4" onSubmit={create}>
          <Field label={t.eventTitle}>
            <Input
              name="title"
              required
              maxLength={100}
              className="min-h-14"
              autoComplete="off"
              placeholder="EYEKIOU Christmas Party…"
            />
          </Field>
          <Button type="submit" size="lg" disabled={busy}>
            {busy ? t.pleaseWait : t.createRoom}
          </Button>
          <ErrorText>{error}</ErrorText>
        </form>
      </Card>
      <Card
        title={t.myRooms}
        hint={account?.email}
        action={
          <div className="flex flex-wrap gap-2">
            <ButtonLink href="/dashboard" variant="primary">
              Dashboard
            </ButtonLink>
            <Button
              variant="quiet"
              onClick={() => {
                logout();
                setAccount(null);
                setLoggedIn(false);
              }}
            >
              {t.logout}
            </Button>
          </div>
        }
      >
        {account?.rooms.length ? (
          <List>
            {account.rooms.map((room) => (
              <ListRow
                key={room.roomCode}
                title={room.title}
                meta={
                  <>
                    <RoomCode code={room.roomCode} /> ·{" "}
                    {new Date(room.createdAt).toLocaleDateString(
                      lang === "el" ? "el-GR" : "en-GB",
                      { day: "numeric", month: "short", year: "numeric" },
                    )}
                  </>
                }
                actions={
                  <>
                    <ButtonLink href={`/host/${room.roomCode}`}>
                      {t.openRoom}
                    </ButtonLink>
                    <Button
                      variant="danger"
                      disabled={busy}
                      aria-label={`${t.deleteRoom}: ${room.title}`}
                      onClick={() => void remove(room)}
                    >
                      {t.deleteRoom}
                    </Button>
                  </>
                }
              />
            ))}
          </List>
        ) : account ? (
          <EmptyState>{t.noRooms}</EmptyState>
        ) : (
          <Button disabled={busy} onClick={() => void load()}>
            {busy ? t.pleaseWait : t.tryAgain}
          </Button>
        )}
      </Card>
    </div>
  );
}
