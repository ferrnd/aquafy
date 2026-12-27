import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { editorialSpecies } from './editorial.js';
import { fetchCommons } from './sources/commons.js';
import { fetchInatTaxa } from './sources/inaturalist.js';
import { readWikidata } from './sources/wikidata.js';
import { photosOf } from './transform/images.js';

const MOST_POPULAR = 520;
const PHOTOS_PER_SPECIES = 5;

const FILE = resolve(import.meta.dirname, '../cutouts/candidates.json');

/** Lists the photos that cutouts/segment.py should try, best candidates first. */
export async function listCutoutCandidates() {
  const fish = await readWikidata();
  const profiled = new Set(editorialSpecies().map((profile) => profile.scientificName));
  const taxa = new Map((await fetchInatTaxa(fish)).map((taxon) => [taxon.id, taxon]));
  const commons = new Map((await fetchCommons(fish)).map((image) => [image.fishbaseId, image]));
  const candidates = fish.flatMap((item, rank) => {
    const taxon = taxa.get(item.inaturalistId ?? 0);
    if (rank >= MOST_POPULAR && !(taxon && profiled.has(taxon.name))) return [];
    // A narrow photo rarely shows a whole fish from the side.
    const photos = photosOf({ taxon, commons: commons.get(item.fishbaseId) })
      .filter((photo) => photo.width / photo.height >= 1.1)
      .slice(0, PHOTOS_PER_SPECIES);
    return photos.length && taxon ? [{ scientificName: taxon.name, photos: photos.map((photo) => photo.url) }] : [];
  });
  await writeFile(FILE, `[\n${candidates.map((item) => JSON.stringify(item)).join(',\n')}\n]\n`);
  console.log(`${candidates.length} species, ${candidates.flatMap((item) => item.photos).length} photos`);
}
