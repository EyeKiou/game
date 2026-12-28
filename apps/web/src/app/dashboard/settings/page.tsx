"use client";
import { LogOut, Mail, MonitorSmartphone, Music } from "lucide-react";
import { useDashboard } from "@/components/dashboard/DashboardProvider";
import { PageHeader, Skeleton } from "@/components/dashboard/DashboardUI";
import { Button, ButtonLink, Card, List, ListRow } from "@/components/ui";
import { logout } from "@/lib/account";

export default function SettingsPage() {
  const { data, onLogout } = useDashboard();
  return (
    <>
      <PageHeader
        eyebrow="Settings"
        title="Account"
        description="Room settings such as questions, prizes, the host token and photos live in each event's Setup tab."
      />
      <Card title="Your account">
        <List>
          <ListRow
            leading={<Mail size={20} className="text-muted" aria-hidden />}
            title="Email"
            meta={data?.email ?? <Skeleton className="mt-1 h-4 w-48" />}
          />
          <ListRow
            leading={
              <MonitorSmartphone size={20} className="text-muted" aria-hidden />
            }
            title="Hosting from other devices"
            meta="Log in with this account on any device to run your shows from there."
          />
        </List>
      </Card>
      <Card
        title="Music credits"
        hint="The game music is free to use as long as its composer is credited."
        action={
          <ButtonLink href="/credits">
            <Music size={16} aria-hidden />
            See credits
          </ButtonLink>
        }
      />
      <Card
        title="Log out"
        hint="Signs this device out. Your events are kept."
        action={
          <Button
            variant="danger"
            onClick={() => {
              logout();
              onLogout();
            }}
          >
            <LogOut size={16} aria-hidden />
            Log out
          </Button>
        }
      />
    </>
  );
}
