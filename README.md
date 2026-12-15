# GAMEON

GAMEON is an initialized pnpm/Turborepo workspace for a web app, API, and shared packages.

## Requirements

- Node.js 20.19+
- pnpm 12
- Docker Compose (for the local PostgreSQL and Redis services)

## Setup

```sh
cp .env.example .env
pnpm install
docker compose up -d
```

Workspace packages live under `apps/` and `packages/`. Run configured workspace tasks with `pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm typecheck`, and `pnpm test` as implementations are added.
