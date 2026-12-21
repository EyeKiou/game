import { execSync } from "node:child_process";
import type { TestProject } from "vitest/node";

/** Creates the test database when needed and brings it up to date. */
export default function migrate(project: TestProject) {
  execSync("prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: project.config.env.DATABASE_URL },
    stdio: ["ignore", "ignore", "inherit"],
  });
}
