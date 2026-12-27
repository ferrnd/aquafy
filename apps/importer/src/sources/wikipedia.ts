import { fetchInBatches, get, wikimedia } from '../http.js';
import type { WikidataFish } from './wikidata.js';

export interface WikipediaExtract {
  fishbaseId: number;
  title: string;
  extract: string;
}

/** Lead section of each species article, as plain text. */
export async function fetchWikipedia(locale: 'en' | 'pt', fish: WikidataFish[]) {
  const titleOf = (item: WikidataFish) => (locale === 'en' ? item.enTitle : item.ptTitle)!;
  return fetchInBatches<WikidataFish, WikipediaExtract>({
    name: `wikipedia-${locale}`,
    items: fish.filter(titleOf).slice(0, wikimedia.speciesLimit),
    size: 20,
    intervalMs: wikimedia.intervalMs,
    async fetchBatch(batch) {
      const params = new URLSearchParams({
        action: 'query',
        prop: 'extracts',
        exintro: '1',
        explaintext: '1',
        exlimit: '20',
        format: 'json',
        formatversion: '2',
        titles: batch.map(titleOf).join('|'),
      });
      const response = await get(`https://${locale}.wikipedia.org/w/api.php?${params}`);
      const { query } = (await response.json()) as {
        query: { pages: { title: string; extract?: string }[] };
      };
      const byTitle = new Map(query.pages.map((page) => [page.title, page.extract]));
      return batch.flatMap((item) => {
        const title = titleOf(item);
        const extract = byTitle.get(title)?.trim();
        return extract ? [{ fishbaseId: item.fishbaseId, title, extract }] : [];
      });
    },
  });
}
