# Installation

## With Docker

You need Docker with Compose 2 and about 4 GB of free disk space.

```bash
docker compose up --build
```

The `database` container applies the migrations, loads the data and exits. The API and the site start after it. To begin again with an empty database, run `docker compose down --volumes`.

## Without Docker

### 1. Requirements

- Node.js 22.12 or newer
- PostgreSQL 18, the version used in development and in CI, with the `pg_trgm` extension, which is part of the standard distribution

### 2. Database

```sql
CREATE ROLE aquafy LOGIN PASSWORD 'choose-a-password';
CREATE DATABASE aquafy OWNER aquafy;
```

The owner of the database can create `pg_trgm`, so no superuser is needed after this.

### 3. Project

```bash
npm ci
cp .env.example .env
```

Set `DATABASE_URL` in `.env`. The other values work as they are for local use. See [environment](environment.md).

```bash
npm run build -w @aquafy/database
npm run migrate:deploy -w @aquafy/database
npm run seed -w @aquafy/database
```

The seed prints the number of rows of each table and ends with `Database ready: 36128 species`.

### 4. Development

```bash
npm run dev -w @aquafy/api
npm run dev -w @aquafy/web
```

### 5. Production build

```bash
npm run build -w @aquafy/api && npm start -w @aquafy/api
npm run build -w @aquafy/web && npm start -w @aquafy/web
```

The API can be off while the site is built. It must be running when pages are visited.

## Common problems

| Symptom | Cause |
| --- | --- |
| `DATABASE_URL` is reported as invalid when the API starts | There is no `.env` at the root of the repository |
| `permission denied to create extension "pg_trgm"` | The role does not own the database |
| Lists are empty | The seed did not run |
| The site shows its error page | The API is not reachable at `API_URL` |
| Search suggestions fail and pages work | The address of the site is missing from `CORS_ORIGINS` |
| `@aquafy/database` cannot be found | `npm run build -w @aquafy/database` did not run |
