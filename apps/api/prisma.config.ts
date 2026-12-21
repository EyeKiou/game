import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// The whole workspace shares the .env file at its root.
if (existsSync("../../.env")) process.loadEnvFile("../../.env");

export default defineConfig({ schema: "prisma/schema.prisma" });
