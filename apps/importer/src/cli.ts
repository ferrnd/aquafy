import { build } from './build.js';
import { listCutoutCandidates } from './cutouts.js';
import { fetchCommons } from './sources/commons.js';
import { fetchFishBase } from './sources/fishbase.js';
import { fetchInatObservations, fetchInatTaxa } from './sources/inaturalist.js';
import { fetchWikidata, readFishes, readSeaLife } from './sources/wikidata.js';
import { fetchWikipedia } from './sources/wikipedia.js';

async function fetchAll() {
  await fetchFishBase();
  await fetchWikidata();
  for (const species of [await readFishes(), await readSeaLife()]) {
    // Requests to the same organisation run one after the other.
    await Promise.all([
      fetchWikipedia('pt', species)
        .then(() => fetchWikipedia('en', species))
        .then(() => fetchCommons(species)),
      fetchInatTaxa(species).then(() => fetchInatObservations(species)),
    ]);
  }
}

const commands: Record<string, () => Promise<void>> = { fetch: fetchAll, build, cutouts: listCutoutCandidates };
const command = commands[process.argv[2] ?? ''];
if (!command) {
  console.error(`Usage: tsx src/cli.ts <${Object.keys(commands).join('|')}>`);
  process.exit(1);
}
await command();
