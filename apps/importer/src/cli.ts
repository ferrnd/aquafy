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
  await Promise.all([
    fetchWikipedia('en', fish),
    fetchWikipedia('pt', fish),
    fetchCommons(fish),
    // Same host, so these two run one after the other.
    fetchInatTaxa(fish).then(() => fetchInatObservations(fish.slice(0, OBSERVATION_LIMIT))),
  ]);
}

const commands: Record<string, () => Promise<void>> = { fetch: fetchAll };
const command = commands[process.argv[2] ?? ''];
if (!command) {
  console.error(`Usage: npm run <${Object.keys(commands).join('|')}> -w @aquafy/importer`);
  process.exit(1);
}
await command();
