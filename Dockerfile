# syntax=docker/dockerfile:1
# One file for the three images: `database` (migrations and data), `api` and `web`.

FROM node:22-slim AS base
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/database/package.json packages/database/
COPY apps/api/package.json apps/api/
COPY apps/importer/package.json apps/importer/
COPY apps/web/package.json apps/web/

FROM base AS build
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
RUN npm ci
COPY packages/database packages/database
RUN npm run build -w @aquafy/database

# Runs once: applies the migrations and loads the snapshot.
FROM build AS database
CMD ["sh", "-c", "npm run migrate:deploy -w @aquafy/database && node packages/database/dist/seed.js"]

FROM build AS api-build
COPY apps/api apps/api
RUN npm run build -w @aquafy/api

FROM base AS api
RUN npm ci --omit=dev --ignore-scripts -w @aquafy/api -w @aquafy/database && npm cache clean --force
COPY --from=build /app/packages/database/dist packages/database/dist
COPY --from=api-build /app/apps/api/dist apps/api/dist
ENV NODE_ENV=production API_PORT=4000
USER node
EXPOSE 4000
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s CMD ["node", "-e", "fetch('http://127.0.0.1:'+process.env.API_PORT+'/api/v1/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "apps/api/dist/main.js"]

FROM build AS web-build
# Both addresses are written into the browser code, so they are needed at build time.
ARG NEXT_PUBLIC_API_URL=http://localhost:4000
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3000
ENV BUILD_STANDALONE=1 NEXT_TELEMETRY_DISABLED=1
COPY apps/web apps/web
RUN npm run build -w @aquafy/web

FROM node:22-slim AS web
WORKDIR /app
COPY --from=web-build --chown=node:node /app/apps/web/.next/standalone ./
COPY --from=web-build --chown=node:node /app/apps/web/.next/static apps/web/.next/static
COPY --from=web-build --chown=node:node /app/apps/web/public apps/web/public
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s CMD ["node", "-e", "fetch('http://127.0.0.1:'+process.env.PORT+'/robots.txt').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "apps/web/server.js"]
