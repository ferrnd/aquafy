# Aquafy

**A bilingual encyclopedia of the world's fishes**, with 36,128 species, its own REST API and a source behind every record.

[![CI](https://github.com/ferrnd/aquafy/actions/workflows/ci.yml/badge.svg)](https://github.com/ferrnd/aquafy/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/code-MIT-0a736e.svg)](LICENSE)

![Home page of Aquafy](docs/images/home.jpg)

Aquafy covers fishes of rivers, lakes, estuaries, reefs, the open ocean and the deep sea, in Brazilian Portuguese and English. When a fact is not known, the page says so. Nothing is filled in by guesswork.

| Catalogue | Species page |
| --- | --- |
| ![Catalogue with combined filters](docs/images/catalogue.jpg) | ![Page of the arapaima](docs/images/species.jpg) |

![Four species drawn to the same scale](docs/images/compare.jpg)

## Features

- **Species pages**: identification, physical traits, distribution map, diet, food web, reproduction, conservation status, aquarium care, photos of living animals, sources and the list of facts still missing
- **Catalogue** with combined filters for water, habitat, country, family, conservation status, size, diet, aquarium care and price
- **Search** that tolerates typos and missing accents, over common names, scientific names and synonyms
- **Comparison** of two to four species, drawn to the same scale and at the size they usually reach, not at the record
- **Light and dark themes**, with each species page in the color of its fish
- **Aquarium compatibility check** for two to eight species, with the reason for each conflict
- **Habitats, families, conservation, statistics and glossary** computed from the database
- **Quiz** with three levels, generated from the catalogue
- **Fish of the day, random fish and favorites** kept in the browser
- **Two complete languages**, with localized addresses, metadata and `hreflang`
- **Cutout photos** on cards: only the fish, on a transparent background. A species without a reliable one gets a labelled placeholder, never the picture of another fish

## Technology

| Part | Built with |
| --- | --- |
| Site | Next.js 16, React 19, TypeScript, Tailwind CSS 4, next-intl |
| API | NestJS 12, Zod, OpenAPI with Swagger UI |
| Data | PostgreSQL 18, Prisma 7 |
| Importer | TypeScript, Parquet, sharp; Python and ONNX Runtime for the cutouts |
| Quality | Vitest, Playwright, axe, ESLint, GitHub Actions, Docker |

## Run it

With Docker, one command starts the database, loads the data and serves everything:

```bash
docker compose up --build
```

Without Docker you need Node.js 22.12 or newer and PostgreSQL 18:

```bash
git clone https://github.com/ferrnd/aquafy.git
cd aquafy
npm ci
cp .env.example .env            # then point DATABASE_URL to your database
npm run build -w @aquafy/database
npm run migrate:deploy -w @aquafy/database
npm run seed -w @aquafy/database   # 36,128 species, one to two minutes
npm run dev -w @aquafy/api         # first terminal
npm run dev -w @aquafy/web         # second terminal
```

| Address | What it serves |
| --- | --- |
| http://localhost:3000 | Site |
| http://localhost:4000/api/v1/fish | API |
| http://localhost:4000/api/docs | Interactive API documentation |

The data ships with the repository, so no key or external service is needed. [Installation](docs/installation.md) covers creating the database and the common problems.

## Try the API

```bash
curl "http://localhost:4000/api/v1/fish/slug/arapaima-gigas?locale=pt-BR"
curl "http://localhost:4000/api/v1/fish?water=FRESH&country=BR&native=true&sort=length&perPage=5"
curl "http://localhost:4000/api/v1/fish/search?q=clown%20fsh"
```

See the [API guide](docs/api.md).

## Tests

```bash
npm run lint && npm run typecheck
npm test                        # unit, data and API tests, needs the seeded database
npm run e2e -w @aquafy/web      # needs the API and the built site running
```

See [testing](docs/testing.md).

## Structure

```text
apps/
  api/         REST API
  importer/    Downloads, cleans and joins the sources into the data snapshot
  web/         Site
packages/
  database/    Prisma schema, migrations, data snapshot and seed
docs/          Technical documentation
```

## Documentation

[Architecture](docs/architecture.md) · [Installation](docs/installation.md) · [Environment](docs/environment.md) · [Database](docs/database.md) · [API](docs/api.md) · [Data sources](docs/data-sources.md) · [Testing](docs/testing.md) · [Deployment](docs/deployment.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

## License

The code is under the [MIT license](LICENSE). The data and the photos keep the licenses of their sources, and part of them **excludes commercial use**: read the [notice](NOTICE) and [data sources](docs/data-sources.md) before reusing them.
