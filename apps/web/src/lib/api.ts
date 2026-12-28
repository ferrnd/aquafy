import 'server-only';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { type AppLocale, routing } from '@/i18n/routing';
import type { components } from './api-types';

type Schemas = components['schemas'];
export type FishCard = Schemas['FishCard'];
export type FishDetail = Schemas['FishDetail'];
export type Image = Schemas['Image'];
export type FoodWeb = Schemas['FoodWeb'];
export type Habitat = Schemas['Habitat'];
export type Family = Schemas['Family'];
export type Country = Schemas['Country'];
export type Statistics = Schemas['Statistics'];
export type GlossaryTerm = Schemas['GlossaryTerm'];
export type Compatibility = Schemas['Compatibility'];
export type DataSource = Schemas['DataSource'];
export type Legend = Schemas['Legend'];
export type LegendDetail = Schemas['LegendDetail'];

export interface Page<T> {
  data: T[];
  meta: Schemas['PageMeta'];
}

export class ApiFailure extends Error {
  constructor(
    readonly status: number,
    path: string,
  ) {
    super(`The API answered ${status} for ${path}`);
  }
}

const HOUR = 3600;

/** Server-side read. The internal key keeps page rendering out of the public rate limit. */
export async function api<T>(
  path: string,
  options: { locale?: AppLocale; revalidate?: number | false; noStore?: boolean } = {},
): Promise<T> {
  // Addresses with a dot skip the language routing, so /favicon.ico arrives here as a language.
  if (options.locale && !hasLocale(routing.locales, options.locale)) notFound();
  const url = new URL(`/api/v1${path}`, process.env.API_URL ?? 'http://localhost:4000');
  if (options.locale) url.searchParams.set('locale', options.locale);
  const key = process.env.INTERNAL_API_KEY;
  const response = await fetch(url, {
    headers: key ? { 'x-internal-key': key } : {},
    ...(options.noStore ? { cache: 'no-store' as const } : { next: { revalidate: options.revalidate ?? HOUR } }),
  });
  if (!response.ok) throw new ApiFailure(response.status, url.pathname);
  return response.json() as Promise<T>;
}

/** Null when the record does not exist. Other failures reach the error page. */
export async function apiOrNull<T>(path: string, options?: Parameters<typeof api>[1]): Promise<T | null> {
  try {
    return (await api<{ data: T }>(path, options)).data;
  } catch (error) {
    if (error instanceof ApiFailure && (error.status === 404 || error.status === 400)) return null;
    throw error;
  }
}

export const data = async <T>(path: string, options?: Parameters<typeof api>[1]) =>
  (await api<{ data: T }>(path, options)).data;
