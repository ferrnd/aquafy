# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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

[Unreleased]: https://github.com/ferrnd/aquafy/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/ferrnd/aquafy/releases/tag/v1.0.0
