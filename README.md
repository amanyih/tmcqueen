# Keys

The web app for **Keys**: practice touch typing, read a detailed lap
report after every test, and race friends in real time in **Typing McQueen**, the live race mode. Next.js 16 · React 19 ·
Better Auth · Drizzle · TanStack Query · Socket.IO client · Tailwind/shadcn ·
Geist.

The game API lives in [hudson](../hudson). This app owns sign-in (Better Auth,
email/password with verification and reset, optional Google/GitHub) and issues the
short-lived JWTs Hudson accepts.

## Features

- **Practice** (no account needed): set up a test as a sentence ("Type for 30
  seconds in English"), punctuation/numbers switches, English and Amharic
  (IME-friendly). A live strip shows time, wpm and accuracy while you type.
- **Lap report** after each test: speed gauge with your personal best, accuracy,
  raw, consistency, burst, per-second chart with error marks, keyboard heatmap of
  missed keys, character breakdown, slowest words; retry the same text or drill
  weak keys. A session panel tracks this session's laps and keys to watch.
  Guests' last result is saved when they sign in.
- **Races**: one-click lobbies with generated names; the host edits settings in
  the lobby; invite friends or an exact @username; opening a lobby asks before
  joining. Races stop on errors (every mistake must be fixed), with a 3·2·1·GO
  countdown, live positions, instant placement, podium and rematch. The races
  page shows live counts, starting grids and the latest winners.
- **Profiles**: generated @usernames (editable), friends, 50+ badges in
  categories, levels/XP, charts, personal bests; public profiles at
  `/u/<username>`.
- **Leaderboard** of best practice results per test; **notifications** with
  inline actions; **settings** (light/dark/system, three color schemes, practice
  defaults, race sound).

## Quick start (local dev)

Prerequisites: Node 22+, pnpm 10 (`corepack enable`), Docker.

```sh
# from the workspace root: Postgres ×2 + Mailpit (mail UI on :8025)
docker compose up -d hudson-db tmcqueen-db mailpit

cd tmcqueen
cp .env.example .env      # then set BETTER_AUTH_SECRET (openssl rand -hex 32)
pnpm install
pnpm db:migrate
pnpm dev                  # http://localhost:3000
```

Start Hudson as well (`cd ../hudson && pnpm start:dev`) for saving results,
leaderboards, profiles and races. Verification/reset emails land in Mailpit.

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` / `pnpm build` / `pnpm start` | Next.js dev / production build / serve |
| `pnpm lint` / `pnpm lint:fix` | Biome |
| `pnpm typecheck` | `tsc` |
| `pnpm test` | Unit tests (Vitest): typing engine and metrics, race standings, URL params, pending results, redirects |
| `pnpm test:e2e` | Playwright against the dev stack (see below) |
| `pnpm db:generate` / `pnpm db:migrate` | Drizzle migrations for the auth schema (`features/auth/db/schema.ts`) |
| `pnpm db:migrate:prod` | Apply migrations with production dependencies only |

### End-to-end tests

With the dev stack running (`pnpm dev`, Hudson, Mailpit), `pnpm test:e2e` covers
sign-up/verify/reset, practice and lap reports, guest result saving, friends and
invites, two-browser races (join prompt, placements, rematch), leaderboards,
profiles, settings and notifications. Specs that need Hudson or Mailpit skip themselves when those
aren't reachable. To test a deployed stack instead:

```sh
E2E_BASE_URL=http://localhost:3100 HUDSON_URL=http://localhost:5100/api \
MAILPIT_URL=http://localhost:8125 pnpm test:e2e
```

## Configuration

See `.env.example`. Server: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`,
`BETTER_AUTH_JWT_ISSUER`/`AUDIENCE`, `SMTP_*`, optional OAuth credentials (social
buttons only appear when configured), `AUTH_RATE_LIMIT`. Browser (baked in at
build time): `NEXT_PUBLIC_BETTER_AUTH_URL`, `NEXT_PUBLIC_BACKEND_URL`, optional
`NEXT_PUBLIC_SOCKET_URL`.

## Project layout

```
app/                 routes (App Router); (auth) and (app) groups
features/<feature>/  components, hooks, engine and types per feature
  practice/engine    pure typing engine (unit-tested), used by practice and races
  race/hooks         useRace: socket state, actions and live progress
lib/                 auth (server/client), api-client, sockets, analyzer, words
proxy.ts             redirects signed-out users away from protected pages
tests/e2e            Playwright specs
```

Deployment: see [DEPLOYMENT.md](DEPLOYMENT.md).
