import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';

const dir = resolve(import.meta.dirname, '../editorial');
const readJson = <T>(path: string): T => JSON.parse(readFileSync(resolve(dir, path), 'utf8')) as T;

export type Locale = 'en' | 'pt';
type Localised<T> = Record<Locale, T>;

/** In-depth profile that completes and overrides the imported data. */
export interface EditorialSpecies {
  scientificName: string;
  names?: Partial<Localised<string>>;
  featured?: boolean;
  texts?: Partial<Record<string, Localised<string>>>;
  /** Replaces the sizes of the database, with a source among `sources`. */
  size?: { commonLengthCm?: number; maxLengthCm?: number; lengthType?: string; maxWeightG?: number };
  aquarium?: Record<string, unknown>;
  trend?: string;
  threats?: { kinds: string[]; sourceUrl: string };
  /** Works that back the profile. */
  sources?: string[];
}

/** Prehistoric species, which no database of living animals has. */
export interface ExtinctSpecies extends EditorialSpecies {
  names: Localised<string>;
  aliases?: string[];
  authorship: string;
  group: string;
  class: string;
  order: string;
  family: string;
  /** Wikipedias with an article about it, which is how the catalogue measures fame. */
  wikipedias: number;
  /** First and last fossils, in millions of years ago. */
  lived: [from: number, to: number];
  waters: ('FRESH' | 'BRACKISH' | 'SALT')[];
  size: { commonLengthCm?: number; maxLengthCm: number; lengthType?: string; maxWeightG?: number };
  diet?: string;
}

export interface EditorialLegend {
  slug: string;
  aliases: string[];
  continent: string | null;
  name: Localised<string>;
  place: Localised<string>;
  lead: Localised<string>;
  story: Localised<string>;
  origin: Localised<string>;
  sources: string[];
  /** Scientific names of the real animals behind it. */
  animals: string[];
  image?: { url: string; width: number; height: number; title: Localised<string>; author: string; license: string; licenseUrl: string | null; sourceUrl: string };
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
  /** A drawing, such as the reconstruction of a prehistoric animal. */
  isDrawing?: boolean;
}

/** Openly licensed drawings and photos of fossils. The importer never shows them as photos of the animal. */
export interface Artwork {
  scientificName: string;
  url: string;
  author: string;
  sourceUrl: string;
  license: string;
  licenseUrl: string | null;
  isFossil?: boolean;
  /** Wikimedia Commons, unless it says otherwise. */
  sourceName?: string;
}

export const editorialSpecies = () =>
  readdirSync(resolve(dir, 'species')).flatMap((file) => readJson<EditorialSpecies[]>(`species/${file}`));

/** Aquatic animals other than fishes, by group: the ones most Wikipedias write about. */
export const seaLife = () => readJson<Record<string, string[]>>('sea-life.json');
export const extinctSpecies = () => readJson<ExtinctSpecies[]>('extinct.json');
export const artwork = () => readJson<Artwork[]>('artwork.json');
/** Species whose length in the source is ten times too big, or a tenth of the real one, as millimetres typed as centimetres. */
export const wrongLengths = () => readJson<string[]>('wrong-lengths.json');
export const legends = () => readJson<EditorialLegend[]>('legends.json');
export const familyNames = () => readJson<Record<string, string>>('family-names.json');
export const portugueseNames = () => readJson<Record<string, string>>('portuguese-names.json');
export const habitatTexts = () =>
  readJson<Record<string, Localised<{ name: string; description: string }>>>('habitats.json');
export const glossary = () =>
  readJson<({ slug: string; topic: string } & Localised<{ name: string; definition: string }>)[]>('glossary.json');
export const prices = () => readJson<EditorialPrice[]>('prices.json');
export const cutouts = () => (existsSync(resolve(dir, 'cutouts.json')) ? readJson<Cutout[]>('cutouts.json') : []);

/** Machine translations by the hash of the English text. See translate/translate.py. */
export function translations() {
  const file = resolve(dir, '../translate/pt.jsonl.gz');
  if (!existsSync(file)) return new Map<string, string>();
  const lines = gunzipSync(readFileSync(file)).toString('utf8').trim().split('\n');
  return new Map(lines.map((line) => JSON.parse(line) as { key: string; pt: string }).map(({ key, pt }) => [key, pt]));
}
