# GAMEON Phase 1–3

GAMEON is a browser-based party game show. It includes event rooms and synchronized lobby views, a server-authoritative game flow, contestant selection, scoring, teams, prizes, 10 bilingual Christmas party game modules, and audience voting.

## Workspace map

```text
apps/api/src/accounts/     Host signup, login, and saved rooms
apps/api/src/storage/      Saves accounts, rooms, and photos to PostgreSQL
apps/api/prisma/           Database schema and migrations
apps/api/src/events/       Room, player session, moderation, and photo API
apps/api/src/games/        Game lifecycle, timers, selection, scoring, content, and audience votes
apps/api/src/server.ts     The API as one request handler, used by the web app and by `pnpm dev`
apps/web/src/pages/api/    Runs the API inside the web app, so one Vercel project serves both
apps/web/src/app/         Event creation and /join, /play/[roomCode], /tv/[roomCode], /host/[roomCode]
apps/web/src/lib/         API client and English/Greek UI copy
packages/types/src/       Shared lobby and participant contracts
packages/game-sdk/src/    Pure game module lifecycle contract
packages/game-modules/    Ten reusable bilingual game modules and sample content
```

## Local setup

Requirements: Node.js 20.19+, pnpm 12, and PostgreSQL. `docker compose up -d postgres` starts a database that matches `.env.example`. With your own PostgreSQL, create the same user first: `psql -d postgres -c "CREATE ROLE gameon LOGIN CREATEDB PASSWORD 'gameon'"`. Redis is not used yet.

```sh
cp .env.example .env
pnpm install
pnpm dev
```

`pnpm dev` creates the `gameon` database when it is missing and applies new migrations.

Open `http://localhost:3000`, create a host account and an event, then open the TV display and scan its QR code with a phone. Log in on any device to reopen your rooms from **My rooms**. The host token is never placed in the TV URL. To host phones on the same Wi-Fi, set `NEXT_PUBLIC_API_URL` in `.env` to `http://<development-computer-LAN-IP>:4000/api`, open the web app from `http://<development-computer-LAN-IP>:3000`, and restart the apps.

## API and real-time events

REST endpoints use the `/api/events` prefix. Hosts create an account with `POST /api/accounts/signup` or log in with `POST /api/accounts/login`, both with `{ "email", "password" }`; each returns a `token` that is sent as `x-account-token` and lasts 30 days. These two routes allow 10 attempts a minute per address. `GET /api/accounts/rooms` lists the host's rooms, `GET /api/accounts/rooms/:code` returns a room's host token to its owner, and `DELETE /api/accounts/rooms/:code` deletes the room with its players and photos.

Create a room with `POST /api/events`, `x-account-token` and `{ "title": "..." }`; the response contains the six-character `roomCode` and a random 256-bit `hostToken`. Joining uses `POST /api/events/:code/join`; reconnect uses `POST /api/events/:code/reconnect` with the local-storage session token. Players edit their own name, department, language, avatar and selfie with `POST /api/events/:code/profile` and `x-session-token`. Host moderation endpoints require `x-host-token`. The photo purge endpoint removes every stored photo for that room.

Screens read everything they show from `GET /api/live/:code/tv`, `/host` (with `x-host-token`) and `/player` (with `x-session-token`). Each answer has a `version`, which goes up with every change, and `dueInMs`, the time until the room changes by itself, such as at the end of a round. No server keeps a clock: the first request after that moment ends the round. On Supabase, every change also sends its version, and nothing else, on the public Realtime topic `room:CODE` for all screens, or `room:CODE:screens` when only the TV and host see a difference. Screens then ask for the new state. `?v=` names the version they heard of, so they never get an older one. Without Supabase, screens ask every 1 to 1.5 seconds. Phones report in with `GET /api/events/:code/here` every 20 seconds and count as connected for 45.

Snapshots contain `roomCode`, title, QR visibility, the `LOBBY` game state, active participant profiles, and connected employee/guest counts. Participant profiles include a random id, name, department, language, category, approval status, avatar/photo URL, connection state, and creation time. Session and host tokens are excluded from snapshots.

Game endpoints use the `/api/games` prefix. `GET /api/games/catalog` lists the modules: Fastest Finger, Picture Duel, Who Is It?, Spin & Solve, Describe the Word, Find It First, Cup Tower, Comeback Challenge, Mystery Gifts, Grand Final, Balloon Burst Challenge, Balloon Battle Arena, Cup Balance Battle, Toilet Paper Race, Ping-Pong Air Football, Plate Wind Challenge, Waist Pendulum Challenge, Shake the Box, Candy Cane Fishing, Elephant Bowling, and Bottle Flip Challenge. Find It First, Cup Tower and the last eleven are played in the room and refereed by the host through `POST /api/games/:code/host-action` (`knock-out`, `back-in`, `goal`). Host-only routes under `/api/games/:code` manage the playlist, round controls, selection, scoring, prizes, and audience voting with `x-host-token`. Hosts can load and replace bilingual content through `GET` and `POST /api/games/:code/content?gameId=<id>`; content is saved with the room. Player inputs use `POST /api/games/:code/player-input` with `x-session-token`, and guest prediction polls use `POST /api/games/:code/audience-vote`. Employee prize points, audience points, and team points are separate. Lifecycle states are `LOBBY → GAME_INTRO → CONTESTANT_SELECTION → ROUND_ACTIVE → ROUND_REVIEW → SCORE_UPDATE → LEADERBOARD → FINAL_PODIUM`. Timer snapshots carry server `endsAt` timestamps; clients derive the countdown from that deadline. Each screen gets its own view: the TV the public state, players their own state, and hosts the full state including private submissions and moderation data. Correct answers stay hidden from players and displays until the host reveals them; Describe the Word secrets are sent only to the selected clue giver and host.

## Event-ready checklist

1. Run `pnpm dev`, create a room, and open the host dashboard.
2. Open `/tv/<roomCode>` on a second screen; scan its QR code or visit `/join?code=<roomCode>` on several phones.
3. Join once as an employee and once as a guest. Confirm the TV and host counts update without refresh; refresh a player page and confirm the same profile reconnects.
4. Approve an employee in the host dashboard and confirm the mobile status updates. Try duplicate names, reject or kick a participant, toggle their category, edit a name, and delete or purge photos.
5. Add each of the 21 games to the playlist and confirm its bilingual sample prompt appears on the TV and player view. For content edits, load that game's JSON in the host editor, edit both `en` and `el`, then save.
6. Join with English and Greek employees and a guest. Check localized options, simultaneous Fastest Finger scoring, separate audience points, and that repeated submissions for one prompt are rejected.
7. Eliminate an employee, start Comeback Challenge, and confirm only eliminated employees are selectable and a first correct answer restores them to active status.
8. In Mystery Gifts, pick and reveal boxes; verify claimed boxes are marked and a claimed box cannot be revealed again. Use host adjudication for photo and spoken answers, and host score/undo controls for overrides.
9. Open an audience poll, vote from phones, verify results are hidden until reveal, and check the revealed results on the TV and phones.
10. Run `pnpm lint`, `pnpm typecheck`, and `pnpm build` for compile verification.

## Deploying to Vercel and Supabase

One Vercel project with the root directory `apps/web` serves the site and the API at the same address. Set these in Vercel:

- `DATABASE_URL` is Supabase's **transaction pooler** address (port 6543) followed by `?pgbouncer=true&connection_limit=5`.
- `NEXT_PUBLIC_SUPABASE_URL` is `https://PROJECT_REF.supabase.co`, and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is the project's publishable key. Browsers use them only to hear that a room changed. Without them the screens still work, but check for changes every second or so.
- Leave `NEXT_PUBLIC_API_URL` unset.

Apply new migrations before deploying a version that needs them, through the **session pooler** (port 5432): `DATABASE_URL="..." pnpm --filter @gameon/api db:deploy`. Keep Supabase's Data API off. The tables also have row level security without policies, so the publishable key cannot read them. In `apps/web/vercel.json`, `regions` keeps the server next to the database; change it if the database is not in Ireland.

Supabase limits how many screens can listen at once: 200 on the Free plan.

To host the API on its own instead, run `node dist/apps/api/src/main.js` in `apps/api` with `NODE_ENV=production`, and set `WEB_URL` to the web app's address (several separated by commas). Browsers on other sites cannot call the API. `TRUST_PROXY_HOPS` is the number of proxies in front of it, 1 by default; the login limit needs it to tell visitors apart.

## Storage

Host accounts, rooms, game state, player sessions, and compressed images are saved in PostgreSQL, at the `DATABASE_URL` in the root `.env`. A change is saved before it is answered, with the room's row locked, so several servers can run the same room. Back the database up and keep it private: it holds selfies and room tokens.

To change the schema, edit `apps/api/prisma/schema.prisma` and run `pnpm --filter @gameon/api db:migrate`. In production, run `pnpm --filter @gameon/api db:deploy` before starting a new version, and use a strong database password.

A room is stored as JSON, so a new field on `EventRoom` or `EngineRoom` is saved without a migration. Give new `EngineRoom` fields a default in `GamesService.initial()`; rooms saved earlier then start with that default.

API tests use a separate `gameon_test` database, which they empty. Set `TEST_DATABASE_URL` to point them elsewhere.

Rooms stay until their host deletes them. Passwords are stored as salted scrypt hashes; there is no password reset yet.
