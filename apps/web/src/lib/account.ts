import { ApiError, request } from "./api";
import { accountSession, hostSession } from "./session";

export type HostRoom = { roomCode: string; title: string; createdAt: string };

/** A request as the logged-in host. An expired login is forgotten, so the form comes back. */
export async function accountRequest<T>(path: string, init?: RequestInit) {
  try {
    return await request<T>(path, {
      ...init,
      headers: { "x-account-token": accountSession.token() },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401)
      accountSession.clear();
    throw error;
  }
}

export async function enter(
  mode: "signup" | "login",
  email: string,
  password: string,
) {
  const { token } = await request<{ token: string }>(`/accounts/${mode}`, {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  accountSession.save(token);
}

export function logout() {
  // Leaves this device even when the server cannot be reached.
  void accountRequest("/accounts/logout", { method: "POST" }).catch(
    () => undefined,
  );
  accountSession.clear();
  hostSession.clearAll();
}

/** The token that runs a room: from the host's account, or one pasted in this tab. */
export async function roomToken(code: string) {
  if (accountSession.token())
    try {
      const room = await accountRequest<{ hostToken: string }>(
        `/accounts/rooms/${code}`,
      );
      return room.hostToken;
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
    }
  return hostSession.token(code);
}
