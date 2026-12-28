import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { artwork, editorialSpecies } from './editorial.js';
import { fetchCommons } from './sources/commons.js';
import { readTable } from './sources/fishbase.js';
import { fetchInatObservations, fetchInatTaxa } from './sources/inaturalist.js';
import { fetchForAll, readFishes, readSeaLife } from './sources/wikidata.js';
import { photosOf } from './transform/images.js';
import { aquariumTrade } from './transform/vocabulary.js';

const MOST_POPULAR = 600;
const SPECIES_PER_RUN = 260;
const PHOTOS_PER_SPECIES = 8;

const directory = resolve(import.meta.dirname, '../cutouts');

/**
 * Lists the photos that cutouts/segment.py should try, best candidates first.
 * Species that already have an approved cutout are left out, so every run
 * reaches further: artwork, profiles, popular species, then Brazilian and
 * aquarium ones.
 */
export async function listCutoutCandidates() {
  const picks = await readFile(resolve(directory, 'picks.txt'), 'utf8');
  const approved = new Set(picks.split('\n').map((line) => line.split('|')[0]!.trim()));
  const ranked = [await readSeaLife(), await readFishes()].flatMap((list) => list.map((item, rank) => ({ item, rank })));
  const profiled = new Set(editorialSpecies().map((profile) => profile.scientificName));
  const taxa = new Map((await fetchForAll(fetchInatTaxa)).map((taxon) => [taxon.id, taxon]));
  const commons = new Map((await fetchForAll(fetchCommons)).map((image) => [image.fishbaseId, image]));
  const observations = new Map((await fetchForAll(fetchInatObservations)).map((item) => [item.taxonId, item.photos]));
  const wanted = new Set<number>();
  for (const row of await readTable('country', ['SpecCode', 'C_Code'])) {
    if (row.C_Code === '076') wanted.add(Number(row.SpecCode));
  }
  for (const row of await readTable('species', ['SpecCode', 'Aquarium'])) {
    if (aquariumTrade(row.Aquarium)) wanted.add(Number(row.SpecCode));
  }

  const candidates = ranked.flatMap(({ item, rank }) => {
    const taxon = taxa.get(item.inaturalistId ?? 0);
    if (!taxon || approved.has(taxon.name)) return [];
    const priority = profiled.has(taxon.name) ? 0 : rank < MOST_POPULAR ? 1 : wanted.has(item.fishbaseId) ? 2 : null;
    if (priority === null) return [];
    const isFish = item.origin !== 'sea-life';
    // A narrow photo rarely shows a whole fish from the side.
    const photos = photosOf({ taxon, observations: observations.get(taxon.id), commons: commons.get(item.fishbaseId) })
      .filter((photo) => !isFish || photo.width / photo.height >= 1.1)
      .slice(0, PHOTOS_PER_SPECIES);
    return photos.length ? [{ priority, scientificName: taxon.name, photos: photos.map((photo) => photo.url) }] : [];
  });
  const drawings = [...Map.groupBy(artwork(), (work) => work.scientificName)].flatMap(([scientificName, works]) =>
    approved.has(scientificName) ? [] : [{ priority: -1, scientificName, photos: works.map((work) => work.url) }],
  );
  const selected = [...Map.groupBy([...drawings, ...candidates].toSorted((a, b) => a.priority - b.priority), (item) => item.scientificName)]
    .slice(0, SPECIES_PER_RUN)
    .map(([scientificName, items]) => ({ scientificName, photos: items.flatMap((item) => item.photos) }));
  await writeFile(
    resolve(directory, 'candidates.json'),
    `[\n${selected.map((item) => JSON.stringify(item)).join(',\n')}\n]\n`,
  );
  console.log(`${selected.length} species, ${selected.flatMap((item) => item.photos).length} photos`);
}
