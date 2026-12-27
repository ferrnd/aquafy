import { api, type FishCard, type Page } from './api';
import type { AppLocale } from '@/i18n/routing';

/** Species ids of an address such as ?ids=1,2, without repeats or rubbish. */
export function parseIds(value: string | string[] | undefined, max: number) {
  const ids = [value ?? []].flat().flatMap((part) => part.split(',')).map(Number);
  return [...new Set(ids.filter((id) => Number.isInteger(id) && id > 0 && id < 2 ** 31))].slice(0, max);
}

/** Cards of the chosen species, in the order chosen. Ids that do not exist are left out. */
export async function selectedFish(ids: number[], locale: AppLocale) {
  if (!ids.length) return [];
  const { data } = await api<Page<FishCard>>(`/fish?ids=${ids.join(',')}`, { locale });
  return ids.flatMap((id) => data.find((fish) => fish.id === id) ?? []);
}
