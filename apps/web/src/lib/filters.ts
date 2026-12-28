/** Address parameters of the catalogue, with the same names as in the API. */
export const FILTERS = [
  'q', 'group', 'extinct', 'water', 'habitat', 'continent', 'country', 'native', 'family', 'iucn', 'threatened', 'endemic', 'climate', 'diet',
  'minLength', 'maxLength', 'suitability', 'difficulty', 'maxVolume', 'minPrice', 'maxPrice', 'withCutout', 'withPhotos',
] as const;
export type Filter = (typeof FILTERS)[number];
export const SORTS = ['popularity', 'name', 'scientificName', '-length', 'length', 'recent', 'price', '-price'] as const;

/** Value of the chip for extinct animals. */
export const EXTINCT = 'EXTINCT';
export const chosenGroup = (query: { get(name: string): string | null; has(name: string): boolean }) => (query.has('extinct') ? EXTINCT : (query.get('group') ?? ''));

type SearchParams = Record<string, string | string[] | undefined>;

/** Known, filled parameters only, in a stable order. Repeated ones become a list. */
export function catalogueQuery(params: SearchParams) {
  const query = new URLSearchParams();
  for (const key of [...FILTERS, 'sort', 'page']) {
    const values = [params[key]].flat().flatMap((value) => value?.trim() || []);
    if (values.length) query.set(key, values.join(','));
  }
  // The animal chips are one choice, and one of them is a filter of its own in the API.
  if (query.get('group') === EXTINCT) {
    query.delete('group');
    query.set('extinct', 'true');
  }
  if (query.get('sort') === 'popularity') query.delete('sort');
  if (query.get('page') === '1') query.delete('page');
  return query;
}

/** The same address without one filter, or without one of its values, back on the first page. */
export function without(query: URLSearchParams, key: string, value?: string) {
  const next = new URLSearchParams(query);
  const rest = value ? (next.get(key)?.split(',') ?? []).filter((item) => item !== value) : [];
  if (rest.length) next.set(key, rest.join(','));
  else next.delete(key);
  next.delete('page');
  return next;
}

/** First, last and nearby pages. Null marks a gap. */
export function pageWindow(page: number, total: number): (number | null)[] {
  const near = [1, page - 1, page, page + 1, total].filter((value) => value >= 1 && value <= total);
  const pages = [...new Set(near)].sort((a, b) => a - b);
  return pages.flatMap((value, index) => {
    const gap = value - (pages[index - 1] ?? value);
    return gap > 2 ? [null, value] : gap === 2 ? [value - 1, value] : [value];
  });
}
