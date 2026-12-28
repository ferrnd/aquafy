import { parseCsv } from '../csv.js';
import { get, isCached, readCache, writeCache } from '../http.js';
import { readTable, SEA_LIFE_ID, type Row } from './fishbase.js';

const PATH = 'wikidata/fish.csv';

const BY_NAME_PATH = 'wikidata/fish-by-name.csv';
const SEA_LIFE_PATH = 'wikidata/sea-life.csv';
const RED_LIST_PATH = 'wikidata/sea-life-red-list.csv';
// Longer addresses are refused.
const NAMES_PER_QUERY = 75;

const query = (match: string, key: string) => `
SELECT ${key} (SAMPLE(?t) AS ?item) (SAMPLE(?image) AS ?img) (SAMPLE(?gbif) AS ?gbifId)
       (SAMPLE(?inat) AS ?inatId) (SAMPLE(?worms) AS ?wormsId)
       (SAMPLE(?en) AS ?enWiki) (SAMPLE(?pt) AS ?ptWiki) (MAX(?links) AS ?sitelinks)
WHERE {
  ${match} ?t wikibase:sitelinks ?links.
  OPTIONAL { ?t wdt:P18 ?image }
  OPTIONAL { ?t wdt:P846 ?gbif }
  OPTIONAL { ?t wdt:P3151 ?inat }
  OPTIONAL { ?t wdt:P850 ?worms }
  OPTIONAL { ?en schema:about ?t; schema:isPartOf <https://en.wikipedia.org/> }
  OPTIONAL { ?pt schema:about ?t; schema:isPartOf <https://pt.wikipedia.org/> }
}
GROUP BY ${key}`;

export interface WikidataFish {
  fishbaseId: number;
  wikidataId: string;
  gbifId: number | null;
  inaturalistId: number | null;
  wormsId: number | null;
  commonsFile: string | null;
  enTitle: string | null;
  ptTitle: string | null;
  sitelinks: number;
  /** Batches of requests never mix origins, so a new species of one leaves the others in place. */
  origin: 'linked' | 'by-name' | 'sea-life';
}

const run = async (sparql: string) =>
  (await get(`https://query.wikidata.org/sparql?query=${encodeURIComponent(sparql)}`, { accept: 'text/csv' })).text();

export async function fetchWikidata() {
  if (!isCached(PATH)) {
    // P938 is the FishBase species id, which links every row to a FishBase record.
    await writeCache(PATH, await run(query('?t wdt:P938 ?fishbase.', '?fishbase')));
    console.log('wikidata: downloaded');
  }
  // Some items, the great white shark among them, lack P938. Their name finds them.
  const linked = new Set(parseCsv(await readCache(PATH)).map((row) => Number(row.fishbase)));
  const species = await readTable('species', ['SpecCode', 'Genus', 'Species']);
  await fetchByName(BY_NAME_PATH, species.filter((row) => Number(row.SpecCode) < SEA_LIFE_ID && !linked.has(Number(row.SpecCode))));
  await fetchByName(SEA_LIFE_PATH, species.filter((row) => Number(row.SpecCode) > SEA_LIFE_ID));
  await fetchRedList();
}

const RED_LIST: Record<string, string> = {
  Q211005: 'LC',
  Q719675: 'NT',
  Q278113: 'VU',
  Q96377276: 'EN',
  Q219127: 'CR',
  Q239509: 'EW',
  Q237350: 'EX',
  Q3245245: 'DD',
};

/** SeaLifeBase lacks the IUCN category of half of its animals, such as the Amazon river dolphin. */
async function fetchRedList() {
  if (isCached(RED_LIST_PATH)) return;
  const items = (await readSeaLife()).map((item) => `wd:${item.wikidataId}`);
  const rows: string[] = [];
  for (let start = 0; start < items.length; start += NAMES_PER_QUERY) {
    const [, ...lines] = (await run(`SELECT ?t ?status WHERE { VALUES ?t { ${items.slice(start, start + NAMES_PER_QUERY).join(' ')} } ?t wdt:P141 ?status }`)).trim().split(/\r?\n/);
    rows.push(...lines);
  }
  await writeCache(RED_LIST_PATH, ['item,status', ...rows].join('\n'));
  console.log(`wikidata: IUCN category of ${rows.length} animals`);
}

/** IUCN categories by Wikidata id. */
export const readRedList = async () => new Map(parseCsv(await readCache(RED_LIST_PATH)).map((row) => [lastSegment(row.item)!, RED_LIST[lastSegment(row.status)!]]));

async function fetchByName(path: string, species: Row[]) {
  if (isCached(path)) return;
  const ids = new Map(species.map((row) => [`${row.Genus} ${row.Species}`, Number(row.SpecCode)]));
  const names = [...ids.keys()].filter((name) => /^[A-Z][a-z]+ [a-z-]+$/.test(name));
  const rows: string[] = [];
  let header = '';
  for (let start = 0; start < names.length; start += NAMES_PER_QUERY) {
    const values = names.slice(start, start + NAMES_PER_QUERY).map((name) => `"${name}"`).join(' ');
    const [head, ...lines] = (await run(query(`VALUES ?name { ${values} } ?t wdt:P225 ?name; wdt:P105 wd:Q7432.`, '?name'))).trim().split(/\r?\n/);
    header = head!.replace(/^name/, 'fishbase');
    // The names hold no commas or quotes, so the id can take their place.
    rows.push(...lines.map((line) => line.replace(/^[^,]+/, (name) => String(ids.get(name)))));
  }
  await writeCache(path, [header, ...rows].join('\n'));
  console.log(`wikidata: ${rows.length} of ${names.length} species found by name`);
}

const integer = (value?: string) => (value && /^\d+$/.test(value) ? Number(value) : null);
const lastSegment = (url?: string) =>
  url ? decodeURIComponent(url.slice(url.lastIndexOf('/') + 1)).replaceAll('_', ' ') : null;

/** Fishes ordered by popularity, so interrupted fetches cover the best known first. */
export const readFishes = () => readOrigins({ linked: PATH, 'by-name': BY_NAME_PATH });
/** The other animals, in the same order. */
export const readSeaLife = () => readOrigins({ 'sea-life': SEA_LIFE_PATH });

/** One fetch for each list, because its limits and batches count from the best known species. */
export const fetchForAll = async <T>(fetch: (species: WikidataFish[]) => Promise<T[]>) => [...(await fetch(await readFishes())), ...(await fetch(await readSeaLife()))];

async function readOrigins(paths: Partial<Record<WikidataFish['origin'], string>>): Promise<WikidataFish[]> {
  const files = await Promise.all(
    (Object.entries(paths) as [WikidataFish['origin'], string][]).map(async ([origin, path]) => parseCsv(await readCache(path)).map((row) => ({ row, origin }))),
  );
  return files
    .flat()
    .map(({ row, origin }) => ({
      fishbaseId: Number(row.fishbase),
      wikidataId: lastSegment(row.item)!,
      gbifId: integer(row.gbifId),
      inaturalistId: integer(row.inatId),
      wormsId: integer(row.wormsId),
      commonsFile: lastSegment(row.img),
      enTitle: lastSegment(row.enWiki),
      ptTitle: lastSegment(row.ptWiki),
      sitelinks: Number(row.sitelinks),
      origin,
    }))
    .filter((fish) => Number.isInteger(fish.fishbaseId))
    .sort((a, b) => b.sitelinks - a.sitelinks || a.fishbaseId - b.fishbaseId);
}
