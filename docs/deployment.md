# Deployment

The public site is at [aquafy-app.vercel.app](https://aquafy-app.vercel.app) and its API at [aquafy-api.vercel.app](https://aquafy-api.vercel.app/api/docs). Both run on Vercel in São Paulo, with a Neon database in the same region, and every change on `main` is published by itself. The data is not: a new snapshot has to be loaded as described in step 1.

Hosting your own copy needs your own accounts and secrets.

It has three parts: a PostgreSQL database, the API as a long-running Node.js service, and the site. The steps below use Vercel for the site and any container host for the API. The same images also run on a single server.

## 1. Database

Create a managed PostgreSQL 18 with `pg_trgm` available, 1 GB of storage and daily backups. Use a connection string with TLS, such as `?sslmode=verify-full`.

Load it once, and again after every release that changes the schema or the data. A clean load takes about 220 MB. Loading over old data needs twice that for a while, so on a small plan start from an empty database:

```bash
docker build --target database -t aquafy-database .
docker run --rm -e DATABASE_URL="postgresql://…" aquafy-database
```

## 2. API

Build the `api` target and run it on any container host, such as Render, Railway, Fly.io or Cloud Run:

```bash
docker build --target api -t aquafy-api .
```

| Setting | Value |
| --- | --- |
| Port | `4000`, or set `API_PORT` |
| Health check | `/api/v1/health` |
| `DATABASE_URL` | From step 1 |
| `CORS_ORIGINS` | Public address of the site |
| `TRUST_PROXY_HOPS` | Number of proxies of the host, usually `1` |
| `INTERNAL_API_KEY` | A generated key, shared with the site |
| `ADMIN_API_KEY` | Only if species will be managed through the API |

The API also runs as a function on Vercel, which needs no container. Import the repository as a second project with **Root Directory** set to `apps/api`. `apps/api/vercel.json` holds the rest. Use the pooled connection string of the database, and add `NODE_OPTIONS=--experimental-require-module`, because Vercel turns off a Node.js feature that NestJS 12 needs.

Start with 512 MB of memory. The rate limit is counted in memory, so each extra instance multiplies it. Use a shared store before scaling out.

## 3. Site

On Vercel, import the repository and set **Root Directory** to `apps/web`. The framework is detected, and the install step uses the lockfile at the root.

| Variable | Value |
| --- | --- |
| `API_URL`, `NEXT_PUBLIC_API_URL` | Public address of the API |
| `NEXT_PUBLIC_SITE_URL` | Public address of the site |
| `INTERNAL_API_KEY` | The same key as in the API |

To run it in a container, pass the public addresses while building:

```bash
docker build --target web -t aquafy-web \
  --build-arg NEXT_PUBLIC_API_URL=https://api.example.com \
  --build-arg NEXT_PUBLIC_SITE_URL=https://example.com .
```

## Images

The cutouts are static files of the site, so the CDN of the host serves them. The build writes a smaller copy of each one for cards and lists. Photos come from the open data bucket of iNaturalist and from Wikimedia Commons, which already work as CDNs, in the sizes those hosts offer. Both skip the image optimizer on purpose: tens of thousands of pictures would exceed the quota of most plans, and visitors would see gaps. To keep copies of your own, store them in a bucket, preserve the credits, change `SpeciesImage.url`, and add the new host to the content security policy in `apps/web/next.config.ts`.

## Domain and HTTPS

Point the domain at the site and a subdomain, such as `api.`, at the API. The hosts above issue certificates on their own. On your own server, put a proxy such as Caddy in front of both, and publish only ports 80 and 443.

## Monitoring and logs

- Check `/api/v1/health` and the home page from outside every minute. The first covers the database as well.
- The API writes one JSON line per request to standard output, with a request id that also appears in error answers. Most hosts index these lines. Key headers are removed from them.
- Alert on answers with status 500 or above and on slow responses.

## Backup

Imported data can be rebuilt from the repository. If species are managed through the API, turn on point-in-time recovery and keep a weekly `pg_dump` outside the provider. Restore one into an empty database from time to time, because an untested backup may not work.

## Before going live

- [ ] New keys were generated, and none came from `docker-compose.yml`
- [ ] `CORS_ORIGINS` has only the public address of the site
- [ ] The database does not accept connections from the open internet, or requires TLS and a strong password
- [ ] `/robots.txt`, `/sitemap/0.xml` and the canonical links show the public address
- [ ] The end-to-end tests pass with `E2E_URL` set to the public address
- [ ] The use respects the non-commercial licenses described in [data sources](data-sources.md)
