# Data sources

Aquafy does not invent data. Every fact comes from one of the sources below, and every page names them.

| Source | Used for | License |
| --- | --- | --- |
| [FishBase](https://www.fishbase.org) v25.04 | Taxonomy, names, measurements, distribution, ecology, reproduction, IUCN category, references | CC BY-NC 3.0 |
| [SeaLifeBase](https://www.sealifebase.org) v25.04 | The same, for 692 other aquatic animals | CC BY-NC 3.0 |
| [Wikidata](https://www.wikidata.org) | Links between databases, number of Wikipedia editions, used as popularity, and the IUCN category of animals other than fishes | CC0 1.0 |
| [Wikipedia](https://www.wikipedia.org) | Introductions in English and Portuguese | CC BY-SA 4.0 |
| [iNaturalist](https://www.inaturalist.org) | Photos of living animals, with place and date | Chosen by each author |
| [Wikimedia Commons](https://commons.wikimedia.org) | Photos | Chosen by each author |

**Commercial use:** FishBase, SeaLifeBase and many photos exclude it. The MIT license of this repository covers the code only. Anyone who wants to use the data commercially must obtain permission or replace those sources.

## Content written for this project

The files in `apps/importer/editorial` were written for this project from cited pages. No biologist or veterinarian has reviewed them; corrections are welcome through the data correction form:

- `species/*.json`: profiles in both languages, each with its sources
- `extinct.json`: 25 prehistoric animals. Ages and sizes are estimates from fossils, and texts say when studies disagree
- `legends.json`: 25 creatures of folklore, kept apart from the species
- `sea-life.json`: which animals of SeaLifeBase enter the catalogue, by group
- `artwork.json`: drawings, reconstructions and fossils. Some give the cutout of animals that no photo shows whole. The others are drawings that iNaturalist lists as photos, and stay out of the galleries
- `wrong-lengths.json`: species whose length in the source is ten times wrong
- `prices.json`: prices seen in Brazilian shops on 27 December 2026, with shop, address and date. They are observations, not an average of the market
- `portuguese-names.json`, `family-names.json`, `habitats.json`, `glossary.json`

Aquarium parameters come from FishBase and, for the in-depth profiles, from the specialist pages cited in each file. The compatibility check applies fixed rules to those parameters. It is educational and does not replace advice from a specialist.

## Animals other than fishes

SeaLifeBase lists more than 100,000 species, most of them known only to specialists. The catalogue takes the ones with articles in the most Wikipedias, checked one by one so that land animals stay out. The shape of the tables is the same as in FishBase, and so are the pages.

## Machine translation

FishBase and SeaLifeBase write in English. When no text in Portuguese exists for a section, the page shows an automatic translation, labelled as such, with the original one click away. The model is MADLAD-400 3B, under the Apache 2.0 license.

A translation is refused when a number or a scientific name does not survive, and the note then stays in English. The checks are in `apps/importer/translate/checks.py`. They catch lost facts, not awkward sentences.

## Photos and cutouts

- Only licenses that allow adaptation and redistribution are accepted: public domain, CC0, CC BY, CC BY-SA, CC BY-NC and CC BY-NC-SA. Photos that forbid derivatives are left out.
- Photos of iNaturalist are the ones its curators chose for each species and, for the best known 1,500, photos of wild animals from research-grade observations, whose identification the community confirmed.
- Photos stay on the servers of the source. The site shows author, license, place and a link to the original.
- **Cutouts are derived works.** The background of a credited photo was removed by a segmentation model, the result was checked visually, and the animal may have been mirrored or rotated to face left. Each one keeps the license of its photo, listed in `apps/importer/editorial/cutouts.json`.
- **Drawings are never presented as photos.** Prehistoric animals use openly licensed reconstructions, and whales use the plates of the United States fisheries service. Both carry a label on the page and `isDrawing` in the API.

## Sizes

FishBase and SeaLifeBase give the largest individual on record, and for some species also the common length and the length at maturity. Records are often twice the usual size, so drawings and scale bars use the typical length: the larger of the common length and the length at maturity. The second one matters because some common lengths come from samples of young fishes. When only the record is known, the drawing uses it and the page says so.

Some records are ten times wrong in the source, most of them millimetres typed as centimetres. `wrong-lengths.json` lists the 82 found by comparing each species with its genus. Those pages show no length instead of a guess.

The bar on each page goes from the typical length to the record. For prehistoric animals it goes from the lowest to the highest estimate.

## What is missing, and why

| Missing | Reason |
| --- | --- |
| IUCN population trend and threats for most species | The IUCN Red List API requires a personal token and forbids republishing its data without permission. The site shows the category recorded by FishBase or Wikidata, with the assessment date when it is known, and threats only for the profiles that cite a source |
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

### Translating new notes

1. Build the snapshot, commit it and run the **Translate** workflow. It translates only the notes that `apps/importer/translate/pt.jsonl.gz` lacks.
2. Join the artifacts with that file: one line for each note, sorted by key.
3. Read a sample, then build the snapshot again and load it.

### Adding cutouts

1. `npm run cutouts -w @aquafy/importer` lists candidate photos in `apps/importer/cutouts/candidates.json`. Species with an approved cutout are skipped.
2. Commit the list and run the **Cutouts** workflow. It produces transparent images and contact sheets as artifacts.
3. Look at the sheets. Approve only whole animals, alone, with intact fins and the right species. Add each one to `apps/importer/cutouts/picks.txt`.
4. To redo approved cutouts instead, for example at another size, run the workflow with the list `picks.txt`, and look at the results again. Some come back with a second animal: keep the earlier cutout of those.
5. `python apps/importer/cutouts/publish.py <folder with the artifacts>`, then build the snapshot and load it.

## Reporting a mistake

Open an issue with the **Data correction** template and a source other people can check. An author who wants a photo removed can use the same form.
