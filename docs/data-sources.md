# Data sources

Aquafy does not invent data. Every fact comes from one of the sources below, and every page names them.

| Source | Used for | License |
| --- | --- | --- |
| [FishBase](https://www.fishbase.org) v25.04 | Taxonomy, names, measurements, distribution, ecology, reproduction, IUCN category, references | CC BY-NC 3.0 |
| [Wikidata](https://www.wikidata.org) | Links between databases, number of Wikipedia editions, used as popularity | CC0 1.0 |
| [Wikipedia](https://www.wikipedia.org) | Introductions in English and Portuguese | CC BY-SA 4.0 |
| [iNaturalist](https://www.inaturalist.org) | Photos of living animals, with place and date | Chosen by each author |
| [Wikimedia Commons](https://commons.wikimedia.org) | Photos | Chosen by each author |

**Commercial use:** FishBase and many photos exclude it. The MIT license of this repository covers the code only. Anyone who wants to use the data commercially must obtain permission or replace those sources.

## Content written for this project

The files in `apps/importer/editorial` were written for this project from cited pages. No biologist or veterinarian has reviewed them; corrections are welcome through the data correction form:

- `species/*.json`: profiles in both languages, each with its sources
- `prices.json`: prices seen in Brazilian shops on 27 December 2026, with shop, address and date. They are observations, not an average of the market
- `portuguese-names.json`, `family-names.json`, `habitats.json`, `glossary.json`

Aquarium parameters come from FishBase and, for the in-depth profiles, from the specialist pages cited in each file. The compatibility check applies fixed rules to those parameters. It is educational and does not replace advice from a specialist.

## Photos and cutouts

- Only licenses that allow adaptation and redistribution are accepted: public domain, CC0, CC BY, CC BY-SA, CC BY-NC and CC BY-NC-SA. Photos that forbid derivatives are left out.
- Photos of iNaturalist are the ones its curators chose for each species and, for the best known 1,500, photos of wild animals from research-grade observations, whose identification the community confirmed.
- Photos stay on the servers of the source. The site shows author, license, place and a link to the original.
- **Cutouts are derived works.** The background of a credited photo was removed by a segmentation model, the result was checked visually, and the fish may have been mirrored or rotated to face left. Each one keeps the license of its photo, listed in `apps/importer/editorial/cutouts.json`.

## Sizes

FishBase gives the largest individual on record, and for some species also the common length and the length at maturity. Records are often twice the usual size, so drawings and scale bars use the typical length: the larger of the common length and the length at maturity. The second one matters because some common lengths come from samples of young fishes. When only the record is known, the drawing uses it and the page says so.

## What is missing, and why

| Missing | Reason |
| --- | --- |
| IUCN population trend and threats for most species | The IUCN Red List API requires a personal token and forbids republishing its data without permission. The site shows the category recorded by FishBase, with its assessment date, and threats only for the profiles that cite a source |
| Prices for most species | There is no open price database. The site says that the price is not available |
| Photos of the least known species | Many deep-sea species have never been photographed alive |
| Cutouts for most species | Each one needs a suitable photo and a visual check |

## Updating

```bash
npm run fetch -w @aquafy/importer            # downloads to .cache, resumes where it stopped
npm run build:snapshot -w @aquafy/importer   # writes packages/database/snapshot
npm run seed -w @aquafy/database             # loads it
```

The importer waits between requests to respect the limits of each source. A complete download without `IMPORTER_CONTACT` takes a few hours. Delete a folder of `.cache` to download that source again.

### Adding cutouts

1. `npm run cutouts -w @aquafy/importer` lists candidate photos in `apps/importer/cutouts/candidates.json`. Species with an approved cutout are skipped.
2. Commit the list and run the **Cutouts** workflow. It produces transparent images and contact sheets as artifacts.
3. Look at the sheets. Approve only whole fishes, alone, with intact fins and the right species. Add each one to `apps/importer/cutouts/picks.txt`.
4. To redo approved cutouts instead, for example at another size, run the workflow with the list `picks.txt`, and look at the results again. Some come back with a second animal: keep the earlier cutout of those.
5. `python apps/importer/cutouts/publish.py <folder with the artifacts>`, then build the snapshot and load it.

## Reporting a mistake

Open an issue with the **Data correction** template and a source other people can check. An author who wants a photo removed can use the same form.
