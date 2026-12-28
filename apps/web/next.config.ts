import type { NextConfig } from "next";
import path from "node:path";
import dotenv from "dotenv";

const root = path.resolve(process.cwd(), "../..");
dotenv.config({ path: path.join(root, ".env") });
const config: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  transpilePackages: ["@gameon/types", "@gameon/config"],
  outputFileTracingRoot: root,
  // Prisma loads its database engine by path, which tracing cannot see.
  outputFileTracingIncludes: {
    "/api/[...path]": [
      "../../node_modules/.pnpm/@prisma+client*/node_modules/.prisma/client/*",
    ],
  },
  webpack(config, { isServer }) {
    // The API is already compiled. Bundling it would break Nest's optional imports.
    if (isServer)
      config.externals.push({
        "@gameon/api/server": "commonjs @gameon/api/server",
      });
    return config;
  },
};
export default config;
