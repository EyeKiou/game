import type { IncomingMessage, ServerResponse } from "node:http";

/** Answers one API request without a server of its own. Built from src/server.ts. */
export function handle(req: IncomingMessage, res: ServerResponse): Promise<void>;
