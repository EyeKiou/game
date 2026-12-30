"use client";
import { ExternalLink, House, QrCode } from "lucide-react";
import { type KeyboardEvent, use, useState } from "react";
import { ControlBar } from "@/components/host/ControlBar";
import { HostLogin } from "@/components/host/HostLogin";
import { PlayersTab } from "@/components/host/PlayersTab";
import { SetupTab } from "@/components/host/SetupTab";
import { ShowTab } from "@/components/host/ShowTab";
import {
  Badge,
  Button,
  ButtonLink,
  LiveDot,
  Page,
  RoomCode,
  Toast,
} from "@/components/ui";
import { useHostRoom } from "@/hooks/useHostRoom";
import { cx } from "@/lib/cx";
import { mergePeople } from "@/lib/people";
import { accountSession } from "@/lib/session";

const tabs = ["Show", "Players", "Setup"] as const;
type Tab = (typeof tabs)[number];

export default function HostPage({
  params,
}: {
  params: Promise<{ roomCode: string }>;
}) {
  const code = use(params).roomCode.toUpperCase();
  const {
    token,
    snapshot,
    game,
    catalog,
    updateCatalog,
    error,
    setError,
    sendGame,
    sendEvent,
  } = useHostRoom(code);
  const [tab, setTab] = useState<Tab>("Show");

  if (!snapshot || !game)
    return (
      <Page width="phone">
        {error ? (
          <HostLogin code={code} message={error} />
        ) : (
          <p className="text-muted" role="status">
            Loading the room…
          </p>
        )}
      </Page>
    );

  /** Arrow keys, Home and End move between tabs, as the ARIA tabs pattern expects. */
  function onTabKey(e: KeyboardEvent<HTMLButtonElement>) {
    const at = tabs.indexOf(tab);
    const keys: Partial<Record<string, Tab>> = {
      ArrowRight: tabs[(at + 1) % tabs.length],
      ArrowLeft: tabs[(at - 1 + tabs.length) % tabs.length],
      Home: tabs[0],
      End: tabs[tabs.length - 1],
    };
    const next = keys[e.key];
    if (!next) return;
    e.preventDefault();
    setTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  }

  const people = mergePeople(snapshot, game);
  const pending = people.filter((p) => p.status === "PENDING").length;

  return (
    <Page
      width="wide"
      aside={
        <div className="flex flex-wrap gap-2">
          {/* Only rendered on the client, after the room loads, so reading storage is safe here. */}
          <ButtonLink
            variant="quiet"
            href={accountSession.token() ? "/dashboard" : "/"}
          >
            <House size={18} aria-hidden />
            {accountSession.token() ? "Dashboard" : "My rooms"}
          </ButtonLink>
          <Button variant="quiet" onClick={() => void sendEvent("qr/toggle")}>
            <QrCode size={18} aria-hidden />
            {snapshot.qrVisible ? "Hide QR code" : "Show QR code"}
          </Button>
          <ButtonLink target="_blank" rel="noreferrer" href={`/tv/${code}`}>
            <ExternalLink size={18} aria-hidden />
            Open TV screen
          </ButtonLink>
        </div>
      }
    >
      <div className="grid gap-2">
        <p className="text-xs font-semibold tracking-[0.2em] text-muted uppercase">
          Host dashboard
        </p>
        <h1 className="text-3xl text-balance sm:text-4xl">{snapshot.title}</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="inline-flex items-center gap-2 rounded-full bg-panel px-3 py-1 ring-1 ring-line">
            <span className="text-muted">Room</span>
            <RoomCode code={code} />
          </span>
          <span className="inline-flex items-center gap-2 rounded-full bg-panel px-3 py-1 ring-1 ring-line">
            <LiveDot on={snapshot.counts.connected > 0} />
            <span className="tabular-nums">
              {snapshot.counts.connected}
            </span>{" "}
            online
          </span>
        </div>
      </div>
      <ControlBar game={game} send={sendGame} />
      <div
        role="tablist"
        aria-label="Host sections"
        className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-xl bg-navy p-1 ring-1 ring-line"
      >
        {tabs.map((name) => (
          <button
            type="button"
            role="tab"
            key={name}
            id={`tab-${name}`}
            aria-controls="host-panel"
            aria-selected={tab === name}
            tabIndex={tab === name ? 0 : -1}
            onClick={() => setTab(name)}
            onKeyDown={onTabKey}
            className={cx(
              "flex min-h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold whitespace-nowrap transition",
              tab === name
                ? "bg-brand/20 text-white ring-1 ring-inset ring-brand/50"
                : "text-muted hover:bg-white/5 hover:text-white",
            )}
          >
            {name}
            {name === "Players" && pending > 0 && (
              <Badge tone="warning">{pending} waiting</Badge>
            )}
          </button>
        ))}
      </div>
      <div id="host-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === "Show" && (
          <ShowTab
            code={code}
            token={token}
            game={game}
            catalog={catalog}
            people={people}
            send={sendGame}
          />
        )}
        {tab === "Players" && (
          <PlayersTab
            code={code}
            token={token}
            game={game}
            people={people}
            sendGame={sendGame}
            sendEvent={sendEvent}
          />
        )}
        {tab === "Setup" && (
          <SetupTab
            code={code}
            token={token}
            game={game}
            catalog={catalog}
            onGameChange={updateCatalog}
            sendGame={sendGame}
            sendEvent={sendEvent}
          />
        )}
      </div>
      <Toast message={error} onClose={() => setError("")} />
    </Page>
  );
}
