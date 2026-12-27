import { fetchInBatches, get, wikimedia } from '../http.js';
import type { WikidataFish } from './wikidata.js';

export interface CommonsImage {
  fishbaseId: number;
  file: string;
  url: string;
  pageUrl: string;
  width: number;
  height: number;
  author: string;
  license: string;
  licenseUrl: string | null;
  categories: string;
  description: string;
}

const text = (html?: string) =>
  (html ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replaceAll('&amp;', '&')
    .replaceAll('&#160;', ' ')
    .replaceAll('&quot;', '"')
    .replace(/\s+/g, ' ')
    .trim();

/** Author and license of the image Wikidata assigns to each species. */
export async function fetchCommons(fish: WikidataFish[]) {
  return fetchInBatches<WikidataFish, CommonsImage>({
    name: 'commons',
    items: fish.filter((item) => item.commonsFile).slice(0, wikimedia.speciesLimit),
    size: 50,
    intervalMs: wikimedia.intervalMs,
    async fetchBatch(batch) {
      const params = new URLSearchParams({
        action: 'query',
        prop: 'imageinfo',
        iiprop: 'url|size|extmetadata',
        iiurlwidth: '1280',
        iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl|Categories|ImageDescription',
        iiextmetadatalanguage: 'en',
        format: 'json',
        formatversion: '2',
        titles: batch.map((item) => `File:${item.commonsFile}`).join('|'),
      });
      const response = await get(`https://commons.wikimedia.org/w/api.php?${params}`);
      const { query } = (await response.json()) as {
        query: {
          pages: {
            title: string;
            imageinfo?: {
              thumburl: string;
              descriptionurl: string;
              width: number;
              height: number;
              extmetadata: Record<string, { value: string } | undefined>;
            }[];
          }[];
        };
      };
      const byTitle = new Map(query.pages.map((page) => [page.title, page.imageinfo?.[0]]));
      return batch.flatMap((item) => {
        const info = byTitle.get(`File:${item.commonsFile}`);
        if (!info) return [];
        const meta = info.extmetadata;
        return [
          {
            fishbaseId: item.fishbaseId,
            file: item.commonsFile!,
            url: info.thumburl,
            pageUrl: info.descriptionurl,
            width: info.width,
            height: info.height,
            author: text(meta.Artist?.value),
            license: text(meta.LicenseShortName?.value),
            licenseUrl: meta.LicenseUrl?.value ?? null,
            categories: meta.Categories?.value ?? '',
            description: text(meta.ImageDescription?.value).slice(0, 500),
          },
        ];
      });
    },
  });
}
