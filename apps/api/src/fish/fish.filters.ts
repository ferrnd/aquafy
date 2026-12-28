import { normalise, Prisma, type Locale } from '@aquafy/database';
import { THREATENED, type FishFilters, type FishQuery } from './fish.schemas.js';

type Where = Prisma.FishSpeciesWhereInput;

const PRESENT = { in: ['NATIVE', 'ENDEMIC', 'INTRODUCED'] } satisfies Prisma.EnumOccurrenceStatusFilter;
const NATIVE = { in: ['NATIVE', 'ENDEMIC'] } satisfies Prisma.EnumOccurrenceStatusFilter;
const WATER = {
  FRESH: { freshwater: true },
  BRACKISH: { brackish: true },
  SALT: { saltwater: true },
} satisfies Record<string, Where>;

const between = (gte?: number, lte?: number) => (gte === undefined && lte === undefined ? undefined : { gte, lte });

/** Prisma does not escape LIKE wildcards, so they are removed with the field separator. */
export const cleanQuery = (query: string) =>
  normalise(query)
    .replace(/[|%_\\-]+/g, ' ')
    .trim();

/** Words without their plural ending, so "tubarões" finds "tubarão". Shorter words only match more. */
export const searchWords = (query: string) =>
  cleanQuery(query)
    .split(/\s+/)
    .map((word) => (word.length > 4 ? word.replace(/(?:[oa]es|s)$/, '') : word))
    .filter(Boolean);

/** Every filter narrows the result, values inside one filter widen it. */
export function toWhere(filters: FishFilters): Where {
  const and: Where[] = [];
  const add = (condition: Where | undefined | false) => condition && and.push(condition);

  const words = searchWords(filters.q ?? '');
  for (const word of words) add({ searchText: { contains: word } });
  // A query made only of symbols matches nothing instead of the whole catalogue.
  add(Boolean(filters.q) && !words.length && { id: { in: [] } });
  add(filters.ids && { id: { in: filters.ids } });
  add(filters.group && { group: { in: filters.group } });
  add(filters.extinct && { OR: [{ livedToMa: { not: null } }, { conservation: { category: { in: ['EX', 'EW'] } } }] });
  add(filters.water && { OR: filters.water.map((water) => WATER[water]) });
  add(filters.family && { family: { name: { in: filters.family, mode: 'insensitive' } } });
  add(filters.order && { family: { order: { name: { in: filters.order, mode: 'insensitive' } } } });
  add(filters.habitat && { habitats: { some: { habitat: { slug: { in: filters.habitat } } } } });
  const inPlace = filters.native ? NATIVE : PRESENT;
  add(filters.country && { countries: { some: { country: { iso2: { in: filters.country } }, status: inPlace } } });
  add(
    filters.continent && { countries: { some: { country: { continent: { in: filters.continent } }, status: inPlace } } },
  );
  add(filters.endemic && { countries: { some: { status: 'ENDEMIC' } } });
  add(filters.iucn && { conservation: { category: { in: filters.iucn } } });
  add(filters.threatened && { conservation: { category: { in: [...THREATENED] } } });
  add(filters.climate && { climate: { in: filters.climate } });
  add(filters.zone && { zone: { in: filters.zone } });
  add(filters.diet && { diet: { category: { in: filters.diet } } });
  add(filters.difficulty && { aquarium: { difficulty: { in: filters.difficulty } } });
  add(filters.suitability && { aquarium: { suitability: { in: filters.suitability } } });
  add(filters.temperament && { aquarium: { temperament: { in: filters.temperament } } });
  const length = between(filters.minLength, filters.maxLength);
  add(length && { maxLengthCm: length });
  add(filters.maxVolume !== undefined && { aquarium: { minVolumeL: { lte: filters.maxVolume } } });
  // The observed range overlaps the requested range.
  const wantsPrice = filters.minPrice !== undefined || filters.maxPrice !== undefined;
  add(
    wantsPrice && {
      prices: {
        some: { kind: 'FISH', currency: 'BRL', min: { lte: filters.maxPrice }, max: { gte: filters.minPrice } },
      },
    },
  );
  add(filters.withPhotos !== undefined && { images: { [filters.withPhotos ? 'some' : 'none']: { kind: 'PHOTO' } } });
  add(filters.withCutout !== undefined && { images: { [filters.withCutout ? 'some' : 'none']: { kind: 'CUTOUT' } } });
  add(filters.featured !== undefined && { featured: filters.featured });
  add(filters.invasive !== undefined && { invasive: filters.invasive });
  return and.length ? { AND: and } : {};
}

/** The id breaks ties, so a species never repeats across pages. */
export function toOrderBy(sort: Exclude<FishQuery['sort'], 'price' | '-price'>, locale: Locale) {
  const direction = sort.startsWith('-') ? 'desc' : 'asc';
  const last = { sort: direction, nulls: 'last' } as const;
  const orders = {
    popularity: [{ popularity: 'desc' }],
    name: [locale === 'pt' ? { namePt: last } : { nameEn: last }, { scientificName: direction }],
    scientificName: [{ scientificName: direction }],
    length: [{ maxLengthCm: last }],
    recent: [{ createdAt: 'desc' }],
  } satisfies Record<string, Prisma.FishSpeciesOrderByWithRelationInput[]>;
  return [...orders[sort.replace('-', '') as keyof typeof orders], { id: 'asc' as const }];
}
