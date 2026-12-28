# Database

PostgreSQL, managed with Prisma. The schema is in [`packages/database/prisma/schema.prisma`](../packages/database/prisma/schema.prisma) and carries comments on the fields that need explaining.

## Model

```mermaid
erDiagram
  TaxonClass ||--o{ TaxonOrder : has
  TaxonOrder ||--o{ Family : has
  Family ||--o{ FishSpecies : has
  FishSpecies ||--o{ CommonName : "is called"
  FishSpecies ||--o{ Synonym : "was called"
  FishSpecies ||--o{ SpeciesText : "is described by"
  FishSpecies ||--o{ SpeciesHabitat : "lives in"
  Habitat ||--o{ SpeciesHabitat : ""
  FishSpecies ||--o{ SpeciesCountry : "occurs in"
  Country ||--o{ SpeciesCountry : ""
  FishSpecies ||--o{ SpeciesRegion : "occurs in"
  Region ||--o{ SpeciesRegion : ""
  FishSpecies ||--o{ SpeciesWaterBody : "occurs in"
  WaterBody ||--o{ SpeciesWaterBody : ""
  FishSpecies ||--o| Diet : has
  FishSpecies ||--o{ FoodItem : eats
  FishSpecies ||--o{ FeedingInteraction : "predator or prey"
  FishSpecies ||--o| Reproduction : has
  FishSpecies ||--o| Conservation : has
  FishSpecies ||--o{ Threat : faces
  FishSpecies ||--o| AquariumProfile : has
  FishSpecies ||--o{ PriceEstimate : costs
  FishSpecies ||--o{ SpeciesImage : "is shown in"
  FishSpecies ||--o{ SpeciesReference : cites
  Reference ||--o{ SpeciesReference : ""
  Legend ||--o{ LegendSpecies : "may come from"
  FishSpecies ||--o{ LegendSpecies : ""
```

`HabitatTranslation`, `GlossaryTerm`, `GlossaryTranslation` and `DataSource` complete the 32 tables.

## Rules worth knowing

- **Ids**: imported fishes keep their FishBase code. Animals of SeaLifeBase have its code plus 5,000,000, and prehistoric ones start at 9,000,000. Species created through the API start at 10,000,000.
- **Every aquatic animal is a row of `FishSpecies`**, whose name dates from version 1.0. `group` tells fishes, mammals, jellyfishes and the others apart, and `livedFromMa` and `livedToMa` exist only for prehistoric species.
- **Legends are not species.** They have a table of their own and never appear in lists or counts of species.
- **No duplicates**: `scientificName` and `slug` are unique, and synonyms point to the accepted species.
- **Unknown values are null.** `missingFields` lists what is missing, `completeness` goes from 0 to 100, and `confidence` is `LOW`, `MEDIUM` or `HIGH`, from the completeness and the number of cited works.
- **Prices** always carry currency, region, date, shop and address. A check constraint keeps `min` at or below `max`.
- **Images** always carry author, license and address of the original. A cutout has the kind `CUTOUT`, and a photo has the kind `PHOTO`. `isDrawing` marks drawings and reconstructions.
- **Search** uses `searchText`, a lowercase column without accents that joins names, synonyms and family, with a trigram index.

## Migrations

```bash
npm run migrate:deploy -w @aquafy/database                 # apply
npm run migrate:dev -w @aquafy/database -- --name add_x    # create after editing the schema
```

`migrate:dev` creates a temporary database, so its role needs the `CREATEDB` permission.

## Seed

`npm run seed -w @aquafy/database` loads the snapshot in one transaction. It is safe to repeat: species are updated in place, their details are replaced as a whole, and species created through the API stay untouched. If anything fails, the database stays as it was.

## Current content

| Records | Number |
| --- | ---: |
| Species | 36,845, of which 709 are not fishes and 25 are prehistoric |
| Common names, synonyms and family searchable for | every species |
| Occurrences by country | 197,854 |
| Descriptive texts | 156,281, of which 75,525 are machine translations |
| Photos | 59,913, of 15,897 species |
| Cutouts | 1,394, of which 44 are drawings |
| Legends | 25 |
| Aquarium profiles | 3,857 |
| Prices observed | 91, of 51 species |
| Feeding records | 11,035 |
| Cited works | 18,507 |

## Backup

```bash
pg_dump --format=custom --file=aquafy.dump "$DATABASE_URL"
pg_restore --clean --if-exists --dbname="$DATABASE_URL" aquafy.dump
```

Imported data can always be rebuilt from the repository. Only species managed through the API depend on backups.
