import type { NextConfig } from "next";
import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(process.cwd(), "../../.env") });
const config: NextConfig = { poweredByHeader: false, devIndicators: false, transpilePackages: ["@gameon/types", "@gameon/config"] };
export default config;
