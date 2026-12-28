"use client";
import {
  BarChart3,
  CalendarDays,
  Gamepad2,
  Gift,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";
import { AccountForm } from "@/components/host/AccountForm";
import { Brand, buttonClass, Card, SkipLink } from "@/components/ui";
import { logout } from "@/lib/account";
import { cx } from "@/lib/cx";
import { copy } from "@/lib/i18n";
import { useDashboard } from "./DashboardProvider";

const nav = [
  { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/dashboard/events", label: "Events", Icon: CalendarDays },
  { href: "/dashboard/games", label: "Game Library", Icon: Gamepad2 },
  { href: "/dashboard/participants", label: "Participants", Icon: Users },
  { href: "/dashboard/prizes", label: "Prizes", Icon: Gift },
  { href: "/dashboard/analytics", label: "Analytics", Icon: BarChart3 },
  { href: "/dashboard/settings", label: "Settings", Icon: Settings },
];

/** Sidebar on desktop, a slide-down menu on phones and tablets. */
export function DashboardShell({ children }: { children: ReactNode }) {
  const { loggedIn, onLogin } = useDashboard();
  const pathname = usePathname() ?? "";
  // The menu remembers the page it was opened on, so navigating closes it without an effect.
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const menuOpen = menuPath === pathname;

  if (loggedIn === false)
    return (
      <main
        id="main"
        className="grid min-h-dvh place-items-center bg-stage p-4"
      >
        <div className="grid w-full max-w-md gap-6">
          <h1 className="sr-only">GAMEON dashboard</h1>
          <Brand className="justify-self-center text-2xl" />
          <Card
            title="Log in to your dashboard"
            hint="Your events, games, players and prizes in one place."
          >
            <AccountForm t={copy.en} initialMode="login" onDone={onLogin} />
          </Card>
        </div>
      </main>
    );

  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)]">
      <SkipLink />
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-r border-line/70 bg-navy p-4 lg:flex">
        <Link
          href="/"
          aria-label="GAMEON home"
          className="rounded-lg px-2 pt-1"
        >
          <Brand />
        </Link>
        <SideNav pathname={pathname} />
      </aside>

      <header className="sticky top-0 z-30 border-b border-line/70 bg-navy/95 backdrop-blur-md lg:hidden">
        <div className="flex min-h-14 items-center justify-between gap-3 px-4">
          <Link href="/" aria-label="GAMEON home" className="rounded-lg">
            <Brand className="text-lg" />
          </Link>
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="dashboard-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuPath(menuOpen ? null : pathname)}
            className={buttonClass({ variant: "quiet" })}
          >
            {menuOpen ? (
              <X size={20} aria-hidden />
            ) : (
              <Menu size={20} aria-hidden />
            )}
          </button>
        </div>
        {menuOpen && (
          <div
            id="dashboard-menu"
            className="animate-rise border-t border-line/70 p-4 motion-reduce:animate-none"
          >
            <SideNav pathname={pathname} />
          </div>
        )}
      </header>

      <main id="main" tabIndex={-1} className="min-w-0 bg-stage outline-none">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 pt-6 pb-16 sm:px-6 lg:px-10 lg:pt-10">
          {children}
        </div>
      </main>
    </div>
  );
}

function SideNav({ pathname }: { pathname: string }) {
  const { data, onLogout } = useDashboard();
  return (
    <nav aria-label="Dashboard" className="flex flex-1 flex-col gap-6">
      <Link
        href="/dashboard/events/new"
        className={buttonClass({ variant: "primary", block: true })}
      >
        <Plus size={18} aria-hidden />
        Create event
      </Link>
      <ul className="grid gap-0.5">
        {nav.map(({ href, label, Icon }) => {
          const current =
            href === "/dashboard"
              ? pathname === href
              : pathname === href ||
                (pathname.startsWith(`${href}/`) &&
                  !pathname.startsWith("/dashboard/events/new"));
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={cx(
                  "flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-semibold transition",
                  current
                    ? "bg-brand/15 text-white ring-1 ring-inset ring-brand/40"
                    : "text-muted hover:bg-white/5 hover:text-white",
                )}
              >
                <Icon
                  size={18}
                  aria-hidden
                  className={current ? "text-brand-soft" : undefined}
                />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="mt-auto grid gap-2 border-t border-line/70 pt-4">
        {data?.email && (
          <p className="truncate px-3 text-xs text-muted" title={data.email}>
            {data.email}
          </p>
        )}
        <button
          type="button"
          onClick={() => {
            logout();
            onLogout();
          }}
          className="flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-semibold text-muted transition hover:bg-white/5 hover:text-white"
        >
          <LogOut size={18} aria-hidden />
          Log out
        </button>
      </div>
    </nav>
  );
}
