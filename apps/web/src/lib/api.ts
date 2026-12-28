export const API =
  process.env.NEXT_PUBLIC_API_URL || "/api";
/** Where picture links that start with /api/ live. Empty when the site serves the API itself. */
export const ORIGIN = API.replace(/\/api\/?$/, "");
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}
export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new ApiError(
      data?.message ?? `Request failed (${response.status})`,
      response.status,
    );
  }
  return response.json();
}
export function qrUrl(url: string) {
  return `https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=8&data=${encodeURIComponent(url)}`;
}
export const errorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;
