import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const dir = resolve(import.meta.dirname, '../editorial');
const readJson = <T>(path: string): T => JSON.parse(readFileSync(resolve(dir, path), 'utf8')) as T;

export type Locale = 'en' | 'pt';
type Localised<T> = Record<Locale, T>;

/** Hand-written profile that completes and overrides the imported data. */
export interface EditorialSpecies {
  scientificName: string;
  names?: Partial<Localised<string>>;
  featured?: boolean;
  texts?: Partial<Record<string, Localised<string>>>;
  aquarium?: Record<string, unknown>;
  trend?: string;
  threats?: { kinds: string[]; sourceUrl: string };
  /** Works that back the profile. */
  sources?: string[];
}

export interface EditorialPrice {
  scientificName: string;
  kind: string;
  min: number;
  max: number;
  currency: string;
  region: string;
  observedAt: string;
  sourceName: string;
  sourceUrl: string;
}

export interface Cutout {
  scientificName: string;
  file: string;
  width: number;
  height: number;
  author: string;
  sourceName: string;
  sourceUrl: string;
  license: string;
  licenseUrl: string | null;
}

export const editorialSpecies = () =>
  readdirSync(resolve(dir, 'species')).flatMap((file) => readJson<EditorialSpecies[]>(`species/${file}`));

export const familyNames = () => readJson<Record<string, string>>('family-names.json');
export const portugueseNames = () => readJson<Record<string, string>>('portuguese-names.json');
export const habitatTexts = () =>
  readJson<Record<string, Localised<{ name: string; description: string }>>>('habitats.json');
export const glossary = () =>
  readJson<({ slug: string; topic: string } & Localised<{ name: string; definition: string }>)[]>('glossary.json');
export const prices = () => readJson<EditorialPrice[]>('prices.json');
export const cutouts = () => (existsSync(resolve(dir, 'cutouts.json')) ? readJson<Cutout[]>('cutouts.json') : []);
