# syntax=docker/dockerfile:1
FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# The browser extension is a workspace package; the site doesn't need its deps.
COPY extension/package.json extension/
RUN pnpm install --frozen-lockfile --ignore-scripts --filter mcqueen
COPY . .
# NEXT_PUBLIC_* values are inlined into the browser bundle at build time.
ARG NEXT_PUBLIC_BETTER_AUTH_URL=http://localhost:3000
ARG NEXT_PUBLIC_BACKEND_URL=http://localhost:5000/api
ARG NEXT_PUBLIC_SOCKET_URL=
ARG NEXT_PUBLIC_CONTACT_EMAIL=
ARG NEXT_PUBLIC_SENTRY_DSN=
ARG NEXT_PUBLIC_DEPLOYMENT_ENVIRONMENT=
ARG CSP_REPORT_URI=
# The commit, in traces and error reports (browser and server).
ARG GIT_SHA=
ENV NEXT_PUBLIC_BETTER_AUTH_URL=$NEXT_PUBLIC_BETTER_AUTH_URL \
    NEXT_PUBLIC_BACKEND_URL=$NEXT_PUBLIC_BACKEND_URL \
    NEXT_PUBLIC_SOCKET_URL=$NEXT_PUBLIC_SOCKET_URL \
    NEXT_PUBLIC_CONTACT_EMAIL=$NEXT_PUBLIC_CONTACT_EMAIL \
    NEXT_PUBLIC_SENTRY_DSN=$NEXT_PUBLIC_SENTRY_DSN \
    NEXT_PUBLIC_DEPLOYMENT_ENVIRONMENT=$NEXT_PUBLIC_DEPLOYMENT_ENVIRONMENT \
    CSP_REPORT_URI=$CSP_REPORT_URI \
    GIT_SHA=$GIT_SHA
# Build-time placeholders only; real values are provided at runtime.
RUN DATABASE_URL=postgres://build:build@localhost:5432/build \
    BETTER_AUTH_SECRET=build-time-placeholder \
    pnpm run build \
  && pnpm prune --prod --ignore-scripts

FROM base AS runner
ARG GIT_SHA=
ENV NODE_ENV=production PORT=3000 GIT_SHA=$GIT_SHA
COPY --from=build --chown=node:node /app/package.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/.next ./.next
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/next.config.mjs ./
COPY --from=build --chown=node:node /app/drizzle ./drizzle
COPY --from=build --chown=node:node /app/scripts ./scripts
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=30s --retries=5 \
  CMD wget -qO- http://127.0.0.1:${PORT}/api/health || exit 1
CMD ["sh", "-c", "node scripts/migrate.mjs && node_modules/.bin/next start -p ${PORT}"]
