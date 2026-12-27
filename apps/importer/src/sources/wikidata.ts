import { parseCsv } from '../csv.js';
import { get, isCached, readCache, writeCache } from '../http.js';
import { readTable } from './fishbase.js';

const PATH = 'wikidata/fish.csv';

const BY_NAME_PATH = 'wikidata/fish-by-name.csv';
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
  matchedByName: boolean;
}

const run = async (sparql: string) =>
  (await get(`https://query.wikidata.org/sparql?query=${encodeURIComponent(sparql)}`, { accept: 'text/csv' })).text();

export async function fetchWikidata() {
  if (!isCached(PATH)) {
    // P938 is the FishBase species id, which links every row to a FishBase record.
    await writeCache(PATH, await run(query('?t wdt:P938 ?fishbase.', '?fishbase')));
    console.log('wikidata: downloaded');
  }
  if (isCached(BY_NAME_PATH)) return;
  // Some items, the great white shark among them, lack P938. Their name finds them.
  const linked = new Set(parseCsv(await readCache(PATH)).map((row) => Number(row.fishbase)));
  const missing = (await readTable('species', ['SpecCode', 'Genus', 'Species'])).filter((row) => !linked.has(Number(row.SpecCode)));
  const ids = new Map(missing.map((row) => [`${row.Genus} ${row.Species}`, Number(row.SpecCode)]));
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
  await writeCache(BY_NAME_PATH, [header, ...rows].join('\n'));
  console.log(`wikidata: ${rows.length} of ${names.length} species found by name`);
}

const integer = (value?: string) => (value && /^\d+$/.test(value) ? Number(value) : null);
const lastSegment = (url?: string) =>
  url ? decodeURIComponent(url.slice(url.lastIndexOf('/') + 1)).replaceAll('_', ' ') : null;

/** Fish ordered by popularity, so interrupted fetches cover the best known first. */
export async function readWikidata(): Promise<WikidataFish[]> {
  const files = await Promise.all([PATH, BY_NAME_PATH].map(async (path) => parseCsv(await readCache(path)).map((row) => ({ row, path }))));
  return files
    .flat()
    .map(({ row, path }) => ({
      fishbaseId: Number(row.fishbase),
      wikidataId: lastSegment(row.item)!,
      gbifId: integer(row.gbifId),
      inaturalistId: integer(row.inatId),
      wormsId: integer(row.wormsId),
      commonsFile: lastSegment(row.img),
      enTitle: lastSegment(row.enWiki),
      ptTitle: lastSegment(row.ptWiki),
      sitelinks: Number(row.sitelinks),
      matchedByName: path === BY_NAME_PATH,
    }))
    .filter((fish) => Number.isInteger(fish.fishbaseId))
    .sort((a, b) => b.sitelinks - a.sitelinks || a.fishbaseId - b.fishbaseId);
}
