import { defineConfig } from "vitest/config";

// The tests empty this database, so it never falls back to DATABASE_URL.
const DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  "postgresql://gameon:gameon@localhost:5432/gameon_test";

export default defineConfig({
  test: { env: { DATABASE_URL }, globalSetup: "./test/migrate.ts" },
});
