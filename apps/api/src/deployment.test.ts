import { expect, test } from "vitest";
import { allowedOrigins, proxyHops } from "./deployment";

const production = { NODE_ENV: "production" };

test("development accepts every site and trusts no proxy", () => {
  expect(allowedOrigins({ WEB_URL: "http://localhost:3000" })).toBeUndefined();
  expect(proxyHops({})).toBe(0);
});

test("production accepts only the sites in WEB_URL", () => {
  expect(
    allowedOrigins({
      ...production,
      WEB_URL: "https://a.example/, https://b.example",
    }),
  ).toEqual(["https://a.example", "https://b.example"]);
  expect(() => allowedOrigins(production)).toThrow("WEB_URL");
  expect(allowedOrigins({ ...production, VERCEL: "1" })).toEqual([]);
});

test("production trusts one proxy unless told otherwise", () => {
  expect(proxyHops(production)).toBe(1);
  expect(proxyHops({ ...production, TRUST_PROXY_HOPS: "" })).toBe(1);
  expect(proxyHops({ ...production, TRUST_PROXY_HOPS: "2" })).toBe(2);
  expect(() => proxyHops({ TRUST_PROXY_HOPS: "yes" })).toThrow();
});
