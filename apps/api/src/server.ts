import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import type { IncomingMessage, ServerResponse } from "node:http";
import { AppModule } from "./app.module";
import { allowedOrigins, corsOrigin, proxyHops } from "./deployment";

export async function createApp() {
  allowedOrigins(); // Stops here when production has no WEB_URL.
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useBodyParser("json", { limit: "512kb" });
  app.set("trust proxy", proxyHops());
  app.enableCors({ origin: corsOrigin });
  app.setGlobalPrefix("api");
  return app;
}

type Handler = (req: IncomingMessage, res: ServerResponse) => void;
let handler: Promise<Handler> | undefined;

/** Answers one request without a port of its own. The app starts with the first one. */
export async function handle(req: IncomingMessage, res: ServerResponse) {
  handler ??= createApp()
    .then(async (app) => {
      await app.init();
      return app.getHttpAdapter().getInstance() as Handler;
    })
    .catch((error) => {
      handler = undefined;
      throw error;
    });
  const run = await handler;
  await new Promise<void>((resolve) => {
    res.once("close", resolve);
    run(req, res);
  });
}
