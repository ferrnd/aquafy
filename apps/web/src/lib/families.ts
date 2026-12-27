import type { AppLocale } from '@/i18n/routing';
import { api, data, type Family, type Page } from './api';

/** Every family. The API serves a hundred at a time. */
export async function allFamilies(locale: AppLocale) {
  const first = await api<Page<Family>>('/families?perPage=100', { locale });
  const rest = await Promise.all(
    Array.from({ length: first.meta.totalPages - 1 }, (_, index) => data<Family[]>(`/families?perPage=100&page=${index + 2}`, { locale })),
  );
  return [first.data, ...rest].flat();
}
