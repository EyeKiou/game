import { existsSync } from "node:fs";
import { createApp } from "./server";

async function bootstrap() {
  // The whole workspace shares the .env file at its root.
  if (existsSync("../../.env")) process.loadEnvFile("../../.env");
  const app = await createApp();
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT ?? 4000), "0.0.0.0");
}
void bootstrap();
