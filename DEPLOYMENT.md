# TMQueen deployment runbook

TMQueen runs on Node 22 with PostgreSQL (for Better Auth). It is normally deployed
with Hudson; the workspace `compose.yml` runs the whole stack.

## Container

`NEXT_PUBLIC_*` values are compiled into the browser bundle, so pass them as
**build args**:

```sh
docker build -t tmcqueen \
  --build-arg NEXT_PUBLIC_BETTER_AUTH_URL=https://<web-app> \
  --build-arg NEXT_PUBLIC_BACKEND_URL=https://<hudson>/api \
  .
docker run -p 3000:3000 \
  -e DATABASE_URL=postgresql://... \
  -e BETTER_AUTH_SECRET=<long random string> \
  -e BETTER_AUTH_URL=https://<web-app> \
  -e BETTER_AUTH_JWT_ISSUER=https://<web-app> \
  -e SMTP_HOST=... -e SMTP_PORT=587 -e SMTP_USER=... -e SMTP_PASSWORD=... \
  tmcqueen
```

On start the container applies pending Drizzle migrations
(`scripts/migrate.mjs`, production dependencies only) and serves on `PORT`
(default 3000) as the unprivileged `node` user. `GET /api/auth/ok` is the health
check.

## Required release checks

```sh
pnpm install --frozen-lockfile
pnpm run lint
pnpm run typecheck
pnpm test
pnpm run build
pnpm test:e2e          # with the dev stack running
docker build -t tmcqueen-local-ci .
```

## Runtime configuration

- `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (public origin).
- `BETTER_AUTH_JWT_ISSUER` (usually the public origin) and
  `BETTER_AUTH_JWT_AUDIENCE` (`hudson`) — Hudson must be configured with the same
  values and with `BETTER_AUTH_JWKS_URL=<this app>/api/auth/jwks`.
- `SMTP_*` for verification and password-reset mail (without `SMTP_HOST`, links
  are logged instead).
- Optional `GOOGLE_CLIENT_ID/SECRET`, `GITHUB_CLIENT_ID/SECRET`; buttons appear only
  when set.
- Better Auth rate limiting is on in production. `AUTH_RATE_LIMIT=off` exists only
  for throwaway test stacks.
- Hudson must be reachable from browsers at `NEXT_PUBLIC_BACKEND_URL`; the race and
  notification sockets use the same origin unless `NEXT_PUBLIC_SOCKET_URL` is set.

## Database operations

Generate new Drizzle migrations with `pnpm run db:generate` after changing
`features/auth/db/schema.ts`; apply with `pnpm run db:migrate`.

Back up the Better Auth database before schema changes:

```sh
pg_dump "$DATABASE_URL" --format=custom --file=tmcqueen-$(date +%Y%m%d%H%M%S).dump
```

Restore into an empty database with:

```sh
pg_restore --dbname "$DATABASE_URL" --clean --if-exists tmcqueen-<timestamp>.dump
```
