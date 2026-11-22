# TMQueen deployment runbook

TMQueen runs on Node 22 with pnpm 10.15.0 and PostgreSQL for Better Auth. Configure the environment from `.env.example`. Hudson must be reachable at `NEXT_PUBLIC_BACKEND_URL`, and Better Auth URLs must match the public frontend origin.

## Required release checks

```sh
pnpm install --frozen-lockfile
pnpm run lint
pnpm run typecheck
pnpm test
pnpm run build
docker build -f Dockerfile -t tmcqueen-local-ci .
```

## Database operations

```sh
pnpm run db:migrate
```

Generate new Drizzle migrations with `pnpm run db:generate` after changing `features/auth/db/schema.ts`.

## Runtime

The container runs Drizzle migrations on startup and then starts Next.js. Provide `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_BETTER_AUTH_URL`, the Hudson API URL (`NEXT_PUBLIC_BACKEND_URL`; the race socket uses the same origin unless `NEXT_PUBLIC_SOCKET_URL` is set), OAuth credentials, and SMTP settings at runtime.

## Backup and restore

Back up the Better Auth database before schema changes:

```sh
pg_dump "$DATABASE_URL" --format=custom --file=tmcqueen-$(date +%Y%m%d%H%M%S).dump
```

Restore into an empty database with:

```sh
pg_restore --dbname "$DATABASE_URL" --clean --if-exists tmcqueen-<timestamp>.dump
```
