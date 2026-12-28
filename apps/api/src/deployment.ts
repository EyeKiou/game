type Env = Record<string, string | undefined>;

/**
 * Websites whose pages may call the API: WEB_URL, or several separated by
 * commas. Undefined allows every site, so phones on the same Wi-Fi work in
 * development. On Vercel the site and the API share one address, so no other
 * site needs access.
 */
export function allowedOrigins(env: Env = process.env) {
  if (env.NODE_ENV !== "production") return undefined;
  const origins = (env.WEB_URL ?? "")
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean)
    .map((url) => new URL(url).origin);
  if (!origins.length && !env.VERCEL)
    throw new Error("WEB_URL must be set to the web app's address");
  return origins;
}

/** Reads the settings per request, because decorators run before .env is loaded. */
export function corsOrigin(
  origin: string | undefined,
  callback: (error: Error | null, allow?: boolean) => void,
) {
  const allowed = allowedOrigins();
  callback(null, !allowed || (!!origin && allowed.includes(origin)));
}

/**
 * How many proxies stand in front of the API. The login limit counts
 * addresses, so without this everyone shares the proxy's address. Too high a
 * number lets callers forge theirs.
 */
export function proxyHops(env: Env = process.env) {
  const fallback = env.NODE_ENV === "production" ? "1" : "0";
  const hops = Number(env.TRUST_PROXY_HOPS?.trim() || fallback);
  if (!Number.isInteger(hops) || hops < 0)
    throw new Error("TRUST_PROXY_HOPS must be a whole number, 0 or more");
  return hops;
}
