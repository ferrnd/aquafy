import { parseCsv } from '../csv.js';
import { get, isCached, readCache, writeCache } from '../http.js';

const PATH = 'wikidata/fish.csv';

// P938 is the FishBase species id, which links every row to a FishBase record.
const QUERY = `
SELECT ?fishbase (SAMPLE(?t) AS ?item) (SAMPLE(?image) AS ?img) (SAMPLE(?gbif) AS ?gbifId)
       (SAMPLE(?inat) AS ?inatId) (SAMPLE(?worms) AS ?wormsId)
       (SAMPLE(?en) AS ?enWiki) (SAMPLE(?pt) AS ?ptWiki) (MAX(?links) AS ?sitelinks)
WHERE {
  ?t wdt:P938 ?fishbase; wikibase:sitelinks ?links.
  OPTIONAL { ?t wdt:P18 ?image }
  OPTIONAL { ?t wdt:P846 ?gbif }
  OPTIONAL { ?t wdt:P3151 ?inat }
  OPTIONAL { ?t wdt:P850 ?worms }
  OPTIONAL { ?en schema:about ?t; schema:isPartOf <https://en.wikipedia.org/> }
  OPTIONAL { ?pt schema:about ?t; schema:isPartOf <https://pt.wikipedia.org/> }
}
GROUP BY ?fishbase`;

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
}

export async function fetchWikidata() {
  if (isCached(PATH)) return;
  const url = `https://query.wikidata.org/sparql?query=${encodeURIComponent(QUERY)}`;
  await writeCache(PATH, await (await get(url, { accept: 'text/csv' })).text());
  console.log('wikidata: downloaded');
}

const integer = (value?: string) => (value && /^\d+$/.test(value) ? Number(value) : null);
const lastSegment = (url?: string) =>
  url ? decodeURIComponent(url.slice(url.lastIndexOf('/') + 1)).replaceAll('_', ' ') : null;

/** Fish ordered by popularity, so interrupted fetches cover the best known first. */
export async function readWikidata(): Promise<WikidataFish[]> {
  return parseCsv(await readCache(PATH))
    .map((row) => ({
      fishbaseId: Number(row.fishbase),
      wikidataId: lastSegment(row.item)!,
      gbifId: integer(row.gbifId),
      inaturalistId: integer(row.inatId),
      wormsId: integer(row.wormsId),
      commonsFile: lastSegment(row.img),
      enTitle: lastSegment(row.enWiki),
      ptTitle: lastSegment(row.ptWiki),
      sitelinks: Number(row.sitelinks),
    }))
    .filter((fish) => Number.isInteger(fish.fishbaseId))
    .sort((a, b) => b.sitelinks - a.sitelinks || a.fishbaseId - b.fishbaseId);
}
