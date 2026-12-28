# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.1.0] - 2026-12-28

### Added

- **692 aquatic animals other than fishes** from SeaLifeBase: whales, dolphins, turtles, jellyfishes, octopuses, crabs, corals and more, with a filter for each group and in-depth profiles of 20 of them
- **25 prehistoric animals**, among them the megalodon, with the time they lived, estimated sizes and credited reconstructions
- **Legends of the water**: 25 creatures of folklore, from the Kraken to Iara and the Boto, with the real animals that may be behind each one
- **A size bar** on species pages. Dragging it makes the animal grow beside a person, from its usual size to the record
- **Results while typing**, in the catalogue and in the header, from the first letter
- **Portuguese version of the FishBase notes**, made by an open translation model, labelled as automatic and refused when a number or a scientific name is lost
- **Cutouts of 214 more animals**, with whales, seals, penguins, turtles and every prehistoric animal
- `group`, `extinct` and `lived` in the API, `GET /legends`, and `isDrawing` for pictures that are not photos
- **Dark theme.** The site follows the system until the reader picks a theme in the header, and remembers the choice
- **A new visual identity** taken from the blue tang, *Paracanthurus hepatus*: cobalt, black and yellow, wide type, rounded panels, and plates tinted with the color of each fish
- **A home page that opens as an aquarium**, with real cutouts swimming in CSS, a pause control, and a still version for people who prefer less motion
- `typicalLength` for each species and `color` for each cutout in the API

### Changed

- Species pages moved from `/fish` to `/species`. The old addresses redirect
- Every page fits screens from 280 to 3,440 pixels wide
- Fishes are drawn at their common length, or at the length at maturity, beside a person standing on squares of a known size. They used to be drawn at the record, which made most large species look twice their usual size. The record is still shown, and marked as such
- Small fishes are compared with a bank card instead of a hand
- 1,149 of the 1,180 cutouts were made again from larger photos, in full color, with more complete fins and cleaner edges. All of them moved from palette PNG to WebP with transparency

### Fixed

- A search typed or a filter chosen before the page finished loading is no longer lost
- 82 species no longer show a length that is ten times wrong in the source, such as gobies of 1 cm listed with 10 cm
- Cutouts are no longer converted on request, which slowed the first visits and would exceed the image quota of hosts
- Suggestions take milliseconds instead of one to four seconds, because the search can now use its index
- Adult lengths that do not fit the record are left out, such as an alligator adult at 1.8 cm
- Old plates and drawings uploaded to iNaturalist no longer appear as photos

## [1.0.0] - 2026-12-27

First release.

### Added

- **Catalogue** of 36,128 fish species built from FishBase, Wikidata, Wikipedia, iNaturalist and Wikimedia Commons, with sources, completeness and confidence for each record
- **REST API** with combined filters, search that tolerates typos, comparison, aquarium compatibility, quiz, statistics, species management, bilingual errors, rate limiting and OpenAPI documentation
- **Site** in English and Brazilian Portuguese: catalogue, species pages, comparison to scale, aquarium check, habitats, families, conservation, statistics, glossary, quiz and favorites
- **In-depth profiles** of 35 species in both languages, with their sources, and prices observed in Brazilian shops for 51 species
- **Cutouts** of 1,180 species on transparent backgrounds, each checked one by one and credited to its author
- **Importer** that downloads, joins and checks the sources, and a snapshot that loads into PostgreSQL in one command
- Docker images, continuous integration, and unit, API, end-to-end and accessibility tests

[Unreleased]: https://github.com/ferrnd/aquafy/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/ferrnd/aquafy/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/ferrnd/aquafy/releases/tag/v1.0.0
