# API guide

Base address: `http://localhost:4000/api/v1`. The interactive documentation is at `/api/docs`, and the OpenAPI document at `/api/docs/openapi.json`. A copy of the contract is in [`apps/api/openapi.json`](../apps/api/openapi.json).

## Endpoints

| Method and path | Returns |
| --- | --- |
| `GET /fish` | Species, with combined filters, sorting and pagination |
| `GET /fish/search?q=` | Ranked search that tolerates typos and missing accents |
| `GET /fish/{id}`, `GET /fish/slug/{slug}` | Full record |
| `GET /fish/{id}/related` | Closest relatives in the catalogue |
| `GET /fish/predators/{id}` | Recorded predators and prey |
| `GET /fish/compare?ids=1,2` | Full records of two to four species |
| `GET /fish/random`, `/fish/today`, `/fish/featured` | One random species, the animal of the day, species with an in-depth profile |
| `GET /fish/endangered`, `/fish/freshwater`, `/fish/saltwater`, `/fish/aquarium` | Ready-made lists. They accept the same filters as `/fish` |
| `GET /fish/habitats`, `GET /habitats`, `GET /habitats/{slug}` | Habitats with their number of species |
| `GET /legends?q=`, `/legends/{slug}` | Creatures of folklore, with the real animals that may be behind them |
| `GET /families`, `/families/{name}`, `/orders`, `/countries` | Taxonomy and places |
| `GET /compatibility?ids=1,2&volume=200` | Whether two to eight species could share a tank, with reasons |
| `GET /quiz?level=easy&count=10` | A new round of questions |
| `GET /glossary`, `/statistics`, `/sources` | Terms, totals, and the databases behind the data |
| `GET /health` | `200`, or `503` when the database is out of reach |
| `POST /fish`, `PATCH /fish/{id}`, `DELETE /fish/{id}` | Species management, with a key |

## Language

Send `Accept-Language: pt-BR` or `?locale=pt-BR`. The parameter wins over the header, and English is the default. It changes long texts and error messages. Names always come in both languages, as `names.en` and `names.pt`.

## Lists

Lists take `page` and `perPage` and answer with `data` and `meta`:

```bash
curl "http://localhost:4000/api/v1/fish?water=FRESH,BRACKISH&country=BR&native=true&maxLength=10&sort=popularity&perPage=2"
```

```json
{
  "data": [{ "id": 10691, "slug": "paracheirodon-innesi", "scientificName": "Paracheirodon innesi", "…": "…" }],
  "meta": { "page": 1, "perPage": 2, "total": 1904, "totalPages": 952 }
}
```

Values of one filter are alternatives: `water=FRESH,BRACKISH` means either. Different filters add up: `water=FRESH&country=BR` means both.

| Filter | Example |
| --- | --- |
| Text | `q=tetra` |
| Water, climate, zone | `water=FRESH`, `climate=TROPICAL`, `zone=REEF_ASSOCIATED` |
| Place | `country=BR`, `continent=SOUTH_AMERICA`, `native=true`, `endemic=true`, `habitat=reefs` |
| Taxonomy | `family=cichlidae`, `order=characiformes` |
| Conservation | `iucn=CR,EN`, `threatened=true`, `invasive=true` |
| Size, in centimetres | `minLength=10&maxLength=50` |
| Diet | `diet=HERBIVORE` |
| Aquarium | `suitability=SUITABLE`, `difficulty=EASY`, `temperament=PEACEFUL`, `maxVolume=100` |
| Price, in BRL | `minPrice=5&maxPrice=50` |
| Images and profiles | `withPhotos=true`, `withCutout=true`, `featured=true` |

The interactive documentation lists every accepted value.

## Errors

Every error has the same shape. `code` is stable, and `message` follows the language of the request.

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Some parameters are invalid.",
    "details": [{ "path": "water.0", "message": "Invalid option: expected one of \"FRESH\"|\"BRACKISH\"|\"SALT\"" }],
    "requestId": "d8ddfd83-35a7-429d-a776-fdd69ceb0565"
  }
}
```

| Status | Codes |
| --- | --- |
| 400 | `VALIDATION_FAILED`, `BAD_REQUEST` |
| 401 | `UNAUTHORIZED` |
| 403 | `WRITES_DISABLED` |
| 404 | `NOT_FOUND`, `SPECIES_NOT_FOUND`, `FAMILY_NOT_FOUND`, `HABITAT_NOT_FOUND` |
| 409 | `SPECIES_EXISTS` |
| 429 | `TOO_MANY_REQUESTS` |
| 500 | `INTERNAL_ERROR` |

## Limits and cache

Each address can make 120 requests per minute by default. The `X-RateLimit-Limit`, `X-RateLimit-Remaining` and `X-RateLimit-Reset` headers show the current state. `GET` answers can be cached for five minutes.

## Managing species

Writes are off until `ADMIN_API_KEY` is set on the server. Send the key in the `x-api-key` header:

```bash
curl -X POST http://localhost:4000/api/v1/fish \
  -H "x-api-key: $ADMIN_API_KEY" -H "Content-Type: application/json" \
  -d '{"scientificName":"Examplus novus","family":"Cichlidae","waters":["FRESH"]}'
```

The scientific name must be new. Importing the snapshot again never touches species created this way.

## Changing the contract

```bash
npm run build -w @aquafy/api
npm run openapi -w @aquafy/api
npm run api:types -w @aquafy/web
```

Commit the two generated files. CI fails when they are out of date.
