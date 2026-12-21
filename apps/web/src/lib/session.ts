import type { Participant } from "@gameon/types";

const playerKey = (code: string) => `gameon-player-${code}`;
const hostKey = (code: string) => `gameon-host-${code}`;

/** Player sessions and host accounts survive closing the browser; a pasted host token lasts for the tab. */
export const playerSession = {
  token: (code: string) => localStorage.getItem(playerKey(code)),
  profile(code: string): Participant | null {
    const saved = localStorage.getItem(`${playerKey(code)}-profile`);
    return saved ? JSON.parse(saved) : null;
  },
  save(code: string, profile: Participant, token?: string) {
    if (token) localStorage.setItem(playerKey(code), token);
    localStorage.setItem(`${playerKey(code)}-profile`, JSON.stringify(profile));
  },
  /** Codes of every room joined on this device. */
  rooms: () =>
    Object.keys(localStorage).flatMap(
      (key) => key.match(/^gameon-player-([A-Z0-9]{6})$/)?.[1] ?? [],
    ),
  clear: (code: string) => localStorage.removeItem(playerKey(code)),
};

export const hostSession = {
  token: (code: string) => sessionStorage.getItem(hostKey(code)) ?? "",
  save: (code: string, token: string) =>
    sessionStorage.setItem(hostKey(code), token),
  clearAll: () =>
    Object.keys(sessionStorage)
      .filter((key) => key.startsWith(hostKey("")))
      .forEach((key) => sessionStorage.removeItem(key)),
};

const accountKey = "gameon-account";
export const accountSession = {
  token: () => localStorage.getItem(accountKey) ?? "",
  save: (token: string) => localStorage.setItem(accountKey, token),
  clear: () => localStorage.removeItem(accountKey),
};
