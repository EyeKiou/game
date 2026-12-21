import { useEffect, useState } from "react";

/** The open tab, kept in the URL (#profile) so links and the back button work. */
export function useHashTab<T extends string>(tabs: readonly [T, ...T[]]) {
  const [tab, setTab] = useState<T>(tabs[0]);
  useEffect(() => {
    const read = () => {
      const hash = window.location.hash.slice(1);
      setTab(tabs.find((name) => name === hash) ?? tabs[0]);
      window.scrollTo(0, 0);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [tabs]);
  return tab;
}
