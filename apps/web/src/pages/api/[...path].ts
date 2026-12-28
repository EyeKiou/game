import { handle } from "@gameon/api/server";
import type { NextApiRequest, NextApiResponse } from "next";

/** Runs the API inside the web app, so both share one deployment and one address. */
export const config = { api: { bodyParser: false, externalResolver: true } };

export default async function api(req: NextApiRequest, res: NextApiResponse) {
  // Next.js adds helpers with the same names as Express's own, and they would win.
  for (const key of ["status", "send", "json", "redirect"] as const)
    delete (res as Partial<NextApiResponse>)[key];
  await handle(req, res);
}
