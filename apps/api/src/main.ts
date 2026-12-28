import "reflect-metadata";
import { existsSync } from "node:fs";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module";
import { allowedOrigins, corsOrigin, proxyHops } from "./deployment";

async function bootstrap() {
  // The whole workspace shares the .env file at its root.
  if (existsSync("../../.env")) process.loadEnvFile("../../.env");
  allowedOrigins(); // Stops here when production has no WEB_URL.
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useBodyParser("json", { limit: "512kb" });
  app.set("trust proxy", proxyHops());
  app.enableCors({ origin: corsOrigin });
  app.setGlobalPrefix("api");
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT ?? 4000), "0.0.0.0");
}
void bootstrap();
