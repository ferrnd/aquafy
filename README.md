# Aquafy

**A bilingual encyclopedia of life in the water**, with 36,845 species, its own REST API and a source behind every record.

**[aquafy-app.vercel.app](https://aquafy-app.vercel.app)** · [API documentation](https://aquafy-api.vercel.app/api/docs)

[![CI](https://github.com/ferrnd/aquafy/actions/workflows/ci.yml/badge.svg)](https://github.com/ferrnd/aquafy/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/code-MIT-0a736e.svg)](LICENSE)

![Home page of Aquafy](docs/images/home.jpg)

Aquafy covers the fishes of the world and the best known whales, dolphins, turtles, jellyfishes, octopuses and other aquatic animals, in Brazilian Portuguese and English. Prehistoric giants such as the megalodon and the legends of the sea have sections of their own. When a fact is not known, the page says so. Nothing is filled in by guesswork.

| Catalogue | Species page |
| --- | --- |
| ![Catalogue filtered to mammals of salt water](docs/images/catalogue.jpg) | ![Page of the orca](docs/images/species.jpg) |

![Blue whale, megalodon, orca and great white shark drawn to the same scale](docs/images/compare.jpg)

## Features

- **Species pages**: identification, physical traits, distribution map, diet, food web, reproduction, conservation status, aquarium care, photos of living animals, sources and the list of facts still missing
- **Prehistoric animals**: 25 species from fossils, with the time they lived, estimated sizes and credited reconstructions
- **Legends of the water**: 25 creatures of folklore, from the Kraken to Iara, with the story, its origin and the real animals that may be behind it
- **Size bar**: drag it and the animal grows beside a person, from its usual size to the record
- **Catalogue** that answers while you type, with combined filters for type of animal, water, habitat, country, family, conservation status, size, diet, aquarium care and price
- **Search** from the first letter, tolerant of typos and missing accents, over common names, scientific names, synonyms and legends
- **Comparison** of two to four species, drawn to the same scale and at the size they usually reach, not at the record
- **Every screen**, from a folded phone of 280 pixels to an ultrawide monitor
- **Light and dark themes**, with each species page in the color of its animal
- **Aquarium compatibility check** for two to eight species, with the reason for each conflict
- **Habitats, families, conservation, statistics and glossary** computed from the database
- **Quiz** with three levels, generated from the catalogue
- **Animal of the day, random species and favorites** kept in the browser
- **Two complete languages**, with localized addresses, metadata and `hreflang`
- **Cutouts** on cards: only the animal, on a transparent background. Drawings and reconstructions are labelled as such. A species without a picture gets a labelled placeholder, never the picture of another one

## Technology

| Part | Built with |
| --- | --- |
| Site | Next.js 16, React 19, TypeScript, Tailwind CSS 4, next-intl |
| API | NestJS 12, Zod, OpenAPI with Swagger UI |
| Data | PostgreSQL 18, Prisma 7 |
| Importer | TypeScript, Parquet, sharp; Python with ONNX Runtime for the cutouts and CTranslate2 for the translations |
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
npm run seed -w @aquafy/database   # 36,845 species, one to two minutes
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
