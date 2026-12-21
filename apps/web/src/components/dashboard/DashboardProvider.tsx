"use client";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { errorMessage, request } from "@/lib/api";
import { type DashboardData, loadDashboard } from "@/lib/dashboard";
import { accountSession } from "@/lib/session";
import type { GameModuleMetadata } from "@gameon/types";

/** Room states change during a show, so the overview refreshes on its own. */
const refreshEveryMs = 15_000;

type Dashboard = {
  /** null until the first load, so pages can show a skeleton. */
  data: DashboardData | null;
  catalog: GameModuleMetadata[];
  error: string;
  loggedIn: boolean | null;
  refresh: () => Promise<void>;
  onLogin: () => void;
  onLogout: () => void;
};

const Context = createContext<Dashboard | null>(null);

export function DashboardProvider({ children }: { children: ReactNode }) {
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [data, setData] = useState<DashboardData | null>(null);
  const [catalog, setCatalog] = useState<GameModuleMetadata[]>([]);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!accountSession.token()) return setLoggedIn(false);
    try {
      setData(await loadDashboard());
      setError("");
      setLoggedIn(true);
    } catch (err) {
      // An expired login clears the token, which brings the login form back.
      setLoggedIn(!!accountSession.token());
      setError(errorMessage(err, "Could not load your events"));
    }
  }, []);

  useEffect(() => {
    void refresh();
    request<GameModuleMetadata[]>("/games/catalog").then(setCatalog, () =>
      setCatalog([]),
    );
  }, [refresh]);

  useEffect(() => {
    if (!loggedIn) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, refreshEveryMs);
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [loggedIn, refresh]);

  // Stable value, so consumers re-render only when the dashboard state itself changes.
  const value = useMemo<Dashboard>(
    () => ({
      data,
      catalog,
      error,
      loggedIn,
      refresh,
      onLogin: () => void refresh(),
      onLogout: () => {
        setData(null);
        setLoggedIn(false);
      },
    }),
    [data, catalog, error, loggedIn, refresh],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useDashboard() {
  const value = useContext(Context);
  if (!value) throw new Error("useDashboard needs a DashboardProvider");
  return value;
}
