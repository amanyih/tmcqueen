# TMQueen deployment runbook

TMQueen runs on Node 22 with PostgreSQL (for Better Auth). It is normally deployed
with Hudson; the workspace `compose.yml` runs the whole stack for development.

Production (one VPS behind its own nginx) uses `deploy/`: `compose.yaml` runs
both apps and their databases from the published images, `.env.example` lists
the server's settings, `nginx/` holds a site per host, and `backup.sh` dumps
both databases nightly. The site is built for its public URLs by
`.github/workflows/container.yml` (repository variables `SITE_URL`, `API_URL`,
`CONTACT_EMAIL`, `SENTRY_DSN` override the defaults).

### Deploys

Every push to `main` (here and in hudson) runs CI, builds the image and, if
both pass, deploys it: `container.yml`'s `deploy` job connects over SSH with a
key that can only run `deploy/deploy.sh` for its own service (a forced command
in `~ubuntu/.ssh/authorized_keys`). The script sets the new tag in
`/opt/tmcq/.env`, waits for the container to be healthy, and puts the previous
tag back if it isn't; deploys from both repos take turns. The GitHub
environment `production` holds the secret `DEPLOY_SSH_KEY` and the variables
`VPS_HOST` and `VPS_KNOWN_HOSTS`.

By hand, on the server: `/opt/tmcq/deploy.sh site sha-<commit>` (or `hudson`),
which is also how to roll back to an earlier build. Changes to
`deploy/compose.yaml`, `backup.sh` or `deploy.sh` are copied to `/opt/tmcq`
by hand; they are not deployed.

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
(default 3000) as the unprivileged `node` user.

Health probes (public, not traced):

- `GET /api/health`: the server is answering. Use it for restarts (the image's
  `HEALTHCHECK` uses it).
- `GET /api/health?ready=1`: 503 while the database is unreachable. Route
  traffic on it.

## Logs

One JSON object per line on stdout, at `LOG_LEVEL` (default `info`), with
`service: "tmcqueen"`. Render, route handler and server action failures are
logged once at `error` with their route, digest and stack. Lines written while
serving a request carry its `trace_id`/`span_id`. Passwords, tokens, emails,
cookies and headers are never logged. Without `SMTP_HOST`, mail is logged
(subject and text, not the recipient) instead of sent.

## Telemetry and error reports

All of it is off until configured.

- **Traces, metrics and logs** (OpenTelemetry, standard settings): set
  `OTEL_EXPORTER_OTLP_ENDPOINT` (and `OTEL_EXPORTER_OTLP_HEADERS` for a hosted
  backend). Next.js's route spans, calls to hudson (which continue the trace
  there through `traceparent`) and Better Auth's Postgres queries are traced.
  Metrics include `http.server.request.duration`, runtime health
  (`nodejs.eventloop.*`, `v8js.*`) and visitors' web vitals
  (`tmcqueen.webvital.{lcp,inp,cls,fcp,ttfb}` by route and rating). Logs are
  shipped too (`OTEL_LOGS_EXPORTER=none` keeps them on stdout only).
  `OTEL_SDK_DISABLED=true` switches it all off.
- **Web vitals** are measured in the browser and posted to `/api/vitals` on
  this site; nothing goes to a third party. Pages are named by route
  (`/u/[handle]`), never by URL, and crawlers are ignored.
- **Server error reports** go to Sentry when `SENTRY_DSN` is set (runtime):
  render and route failures, tagged with the route, the digest shown on the
  error page and the trace id, and unexpected Better Auth errors.
- **Browser error reports** need `NEXT_PUBLIC_SENTRY_DSN` at build time (it is
  public by design). They go through this site (`POST /monitoring`, which only
  forwards to that DSN's project), so they aren't blocked and the CSP stays
  `'self'`. The SDK loads only when this is set. Reported: uncaught errors,
  error pages, hudson 5xx answers (tagged with hudson's `request_id`), not
  4xx or lost connections. Optional `NEXT_PUBLIC_DEPLOYMENT_ENVIRONMENT`.
- Reports name the user by id only, without request data, query strings,
  breadcrumbs or emails.
- `GIT_SHA` names the build (`service.version`, the Sentry release; set it at
  build time for browser reports).
- `CSP_REPORT_URI` (build time, optional) sends CSP violation reports there,
  e.g. Sentry's security endpoint for the project. Off by default: reports
  include the page URL.

### Following a failure

The error page shows a reference: the server's digest (search the logs or
Sentry's `digest` tag) or the browser report's id. A bug report sent within
ten minutes of an error attaches it, or the failed hudson call's request id,
which hudson logs as `requestId`. From a Sentry issue, its `trace_id` tag
opens the trace, and the trace id finds both services' log lines.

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
