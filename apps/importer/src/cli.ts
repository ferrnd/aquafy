import { build } from './build.js';
import { listCutoutCandidates } from './cutouts.js';
import { fetchCommons } from './sources/commons.js';
import { fetchFishBase } from './sources/fishbase.js';
import { fetchInatObservations, fetchInatTaxa } from './sources/inaturalist.js';
import { fetchWikidata, readWikidata } from './sources/wikidata.js';
import { fetchWikipedia } from './sources/wikipedia.js';

/** Species that also get located, dated photos. One request each, so it is capped. */
const OBSERVATION_LIMIT = 1500;

async function fetchAll() {
  await Promise.all([fetchFishBase(), fetchWikidata()]);
  const fish = await readWikidata();
  // Requests to the same organisation run one after the other.
  await Promise.all([
    fetchWikipedia('pt', fish)
      .then(() => fetchWikipedia('en', fish))
      .then(() => fetchCommons(fish)),
    fetchInatTaxa(fish).then(() => fetchInatObservations(fish.slice(0, OBSERVATION_LIMIT))),
  ]);
}

const commands: Record<string, () => Promise<void>> = { fetch: fetchAll, build, cutouts: listCutoutCandidates };
const command = commands[process.argv[2] ?? ''];
if (!command) {
  console.error(`Usage: tsx src/cli.ts <${Object.keys(commands).join('|')}>`);
  process.exit(1);
}
await command();
