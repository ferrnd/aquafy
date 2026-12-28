# Architecture

Aquafy is a monorepo with four npm workspaces. Data flows in one direction, from the public sources to the reader.

```mermaid
flowchart LR
  subgraph Sources
    FB[FishBase and SeaLifeBase]
    WD[Wikidata]
    WP[Wikipedia]
    IN[iNaturalist]
    CM[Wikimedia Commons]
  end
  ED[In-depth profiles] --> IM
  FB & WD & WP & IN & CM --> IM[apps/importer]
  IM --> SN[(Snapshot<br/>CSV files in the repository)]
  SN -->|seed| DB[(PostgreSQL)]
  DB --> API[apps/api]
  API --> WEB[apps/web]
  API --> OTHER[Any other client]
  WEB --> R((Reader))
```

## Parts

**`apps/importer`** downloads the sources, joins them by species code and scientific name, and writes a compressed snapshot. It runs on demand, never while someone is reading the site.

**`packages/database`** owns the Prisma schema, the migrations, the snapshot and the seed. The API and the importer share its types.

**`apps/api`** is the only part that talks to the database. It validates input, applies rate limits and answers in the requested language.

**`apps/web`** renders pages on the server from the API. The browser calls the API directly only for interactive parts: search suggestions, quiz, favorites and the species pickers.

## Decisions

### The data snapshot lives in the repository

Cloning the repository is enough to run the whole product, tests always see the same data, and every data change shows up in the history. A production site keeps working if a source goes offline. The cost is about 15 MB of compressed files.

### Species ids come from FishBase

`FishSpecies.id` is the FishBase species code, so repeated imports update the same row and two names of one species cannot create two records. SeaLifeBase counts from 1 as well, so its codes are moved up by 5,000,000. Species created through the API start at 10,000,000. The scientific name and the slug are unique as well.

### Unknown is a value

Fields without a source stay empty. Each record keeps its completeness, its confidence and the list of missing facts, and the site shows all three. "Price not available" is a normal answer.

### Search uses PostgreSQL

Names, synonyms and family are normalized into one text column with a trigram index. That covers partial words, typos and accents for tens of thousands of species without another service to run.

### Pages are built on the first visit

Building 73,000 pages in advance would make every deployment slow. Species, family and habitat pages are rendered when first requested and cached for an hour. Catalogue, comparison and aquarium pages depend on the query, so they are rendered on each request while the API answers behind them are cached.

### Types come from the contract

The API schemas are written once in Zod. They validate requests, produce the OpenAPI document and, through it, the types of the web client. CI fails when the committed contract and the code differ.

### The theme is CSS

Every color token holds a light and a dark value with `light-dark()`, and `color-scheme` picks one, for the page or for a part of it. Pages are cached, so the server cannot know the theme of the reader: a small script in the head sets it before the first paint. Animations are CSS too, and stop for people who prefer less motion.

### Translations are made once and stored

The Portuguese version of 60,000 notes comes from a model that runs in GitHub Actions, not when a page opens. The result is a file in the repository, keyed by a hash of the English text: a note that changes loses its translation instead of keeping a wrong one.

### Cutouts are checked one by one

A segmentation model proposes cutouts from openly licensed photos, and nothing is published without being looked at: cropped fins, hands, a second animal or false colors are rejected. The approved list is in the repository with author, license and address of the original photo.

## Growth

The catalogue is paginated and filtered in the database, and nothing loads the full list into the browser. The sitemap is split into parts of ten thousand addresses. The API keeps no state between requests except the rate limit counters, which are in memory: running more than one instance requires a shared store for `@nestjs/throttler`, such as Redis.
