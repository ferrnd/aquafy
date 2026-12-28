import { Prisma, type Locale, type SpeciesImage } from '@aquafy/database';
import { NOTICES, THREATENED, type FishCard, type FishDetail } from './fish.schemas.js';

export const CARD = {
  id: true,
  slug: true,
  scientificName: true,
  nameEn: true,
  namePt: true,
  group: true,
  livedFromMa: true,
  livedToMa: true,
  freshwater: true,
  brackish: true,
  saltwater: true,
  bodyShape: true,
  climate: true,
  zone: true,
  maxLengthCm: true,
  commonLengthCm: true,
  reproduction: { select: { maturityLengthCm: true } },
  lengthType: true,
  family: { select: { name: true, nameEn: true, namePt: true } },
  conservation: { select: { category: true } },
  aquarium: { select: { suitability: true, difficulty: true } },
  // The best picture: a cutout, or a photo when there is none.
  images: { orderBy: [{ kind: 'asc' }, { position: 'asc' }], take: 1 },
} satisfies Prisma.FishSpeciesSelect;

export const DETAIL = {
  family: { include: { order: { include: { class: true } } } },
  commonNames: { orderBy: { id: 'asc' } },
  synonyms: { orderBy: { name: 'asc' } },
  texts: true,
  habitats: { include: { habitat: { include: { translations: true } } } },
  countries: { include: { country: true } },
  regions: { include: { region: { include: { country: true } } } },
  waterBodies: { include: { waterBody: true } },
  diet: true,
  foodItems: { orderBy: { records: 'desc' } },
  reproduction: true,
  conservation: true,
  threats: true,
  aquarium: true,
  prices: { orderBy: [{ kind: 'asc' }, { min: 'asc' }] },
  images: { orderBy: [{ kind: 'asc' }, { position: 'asc' }] },
  references: { include: { reference: true } },
  legends: { include: { legend: { select: { slug: true, nameEn: true, namePt: true } } } },
} satisfies Prisma.FishSpeciesInclude;

type CardRow = Prisma.FishSpeciesGetPayload<{ select: typeof CARD }>;
type DetailRow = Prisma.FishSpeciesGetPayload<{ include: typeof DETAIL }>;

const day = (date: Date | null) => date?.toISOString().slice(0, 10) ?? null;
const range = (min: number | null, max: number | null) => ({ min, max });

export function toImage(row: SpeciesImage) {
  const { id: _, speciesId: __, kind: ___, position: ____, takenAt, ...image } = row;
  return { ...image, takenAt: day(takenAt) };
}

/**
 * Records are often twice the size of the fishes people meet, so drawings use
 * the common length. Some of those come from samples of young fishes: an adult
 * is at least as long as the species is at maturity.
 */
export function typicalLength(max: number | null, common: number | null, maturity: number | null): FishCard['typicalLength'] {
  const known = [
    { cm: common, basis: 'COMMON' as const },
    { cm: maturity, basis: 'MATURITY' as const },
  ].flatMap(({ cm, basis }) => (cm && (!max || cm <= max) ? [{ cm, basis }] : []));
  if (known.length) return known.reduce((largest, item) => (item.cm > largest.cm ? item : largest));
  return max ? { cm: max, basis: 'MAXIMUM' } : null;
}

export function toCard(row: CardRow): FishCard {
  const cutout = row.images.find((image) => image.kind === 'CUTOUT');
  const photo = row.images.find((image) => image.kind === 'PHOTO');
  return {
    id: row.id,
    code: `AQF-${String(row.id).padStart(5, '0')}`,
    slug: row.slug,
    scientificName: row.scientificName,
    names: { en: row.nameEn, pt: row.namePt },
    family: { name: row.family.name, names: { en: row.family.nameEn, pt: row.family.namePt } },
    group: row.group,
    lived: row.livedFromMa !== null && row.livedToMa !== null ? { fromMa: row.livedFromMa, toMa: row.livedToMa } : null,
    waters: [
      ...(row.freshwater ? (['FRESH'] as const) : []),
      ...(row.brackish ? (['BRACKISH'] as const) : []),
      ...(row.saltwater ? (['SALT'] as const) : []),
    ],
    bodyShape: row.bodyShape,
    climate: row.climate,
    zone: row.zone,
    maxLengthCm: row.maxLengthCm,
    typicalLength: typicalLength(row.maxLengthCm, row.commonLengthCm, row.reproduction?.maturityLengthCm ?? null),
    lengthType: row.lengthType,
    iucn: row.conservation?.category ?? 'NE',
    suitability: row.aquarium?.suitability ?? null,
    difficulty: row.aquarium?.difficulty ?? null,
    cutout: cutout ? toImage(cutout) : null,
    photo: photo && !cutout ? toImage(photo) : null,
  };
}

const PROVENANCE_RANK = ['EDITORIAL', 'WIKIPEDIA', 'FISHBASE', 'SEALIFEBASE', 'MACHINE_TRANSLATION'];

/** One text per section: the requested language first, then the most trusted source. */
export function pickTexts(rows: DetailRow['texts'], locale: Locale): FishDetail['texts'] {
  const score = (row: DetailRow['texts'][number]) =>
    (row.locale === locale ? 0 : 10) + PROVENANCE_RANK.indexOf(row.provenance);
  return [...Map.groupBy(rows, (row) => row.section).values()].map((texts) => {
    const ranked = texts.toSorted((a, b) => score(a) - score(b));
    const { section, locale, provenance, body, sourceUrl, license } = ranked[0]!;
    // A translation is made from the most trusted text of the other language.
    const original = provenance === 'MACHINE_TRANSLATION' ? ranked.find((row) => row.locale !== locale) : undefined;
    return {
      section,
      locale,
      provenance,
      body,
      sourceUrl,
      license,
      original: original ? { provenance: original.provenance, locale: original.locale, body: original.body } : null,
    };
  });
}

function noticesOf(row: DetailRow) {
  const applies: Record<(typeof NOTICES)[number], boolean> = {
    CITES: Boolean(row.conservation?.citesAppendix),
    THREATENED: (THREATENED as readonly string[]).includes(row.conservation?.category ?? 'NE'),
    INVASIVE: row.invasive,
    DANGEROUS: ['TRAUMATOGENIC', 'VENOMOUS'].includes(row.humanDanger ?? ''),
  };
  return NOTICES.filter((notice) => applies[notice]);
}

function toReferences(rows: DetailRow['references']): FishDetail['references'] {
  return [...Map.groupBy(rows, (row) => row.referenceId).values()]
    .map((group) => {
      const { id, citation, title, year, doi } = group[0]!.reference;
      return { id, topics: group.map((row) => row.topic).sort(), citation, title, year, doi };
    })
    .sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || a.id - b.id);
}

export function toDetail(row: DetailRow, locale: Locale): FishDetail {
  const { aquarium, conservation, reproduction, family } = row;
  const localName = (en: string, pt: string | null) => (locale === 'pt' ? (pt ?? en) : en);
  return {
    ...toCard(row),
    authorship: row.authorship,
    taxonomy: {
      class: family.order.class.name,
      order: family.order.name,
      family: family.name,
      subfamily: row.subfamily,
      genus: row.genus,
    },
    commonNames: {
      en: row.commonNames.filter((name) => name.locale === 'en').map((name) => name.name),
      pt: row.commonNames.filter((name) => name.locale === 'pt').map((name) => name.name),
    },
    synonyms: row.synonyms.map(({ name, authorship }) => ({ name, authorship })),
    commonLengthCm: row.commonLengthCm,
    maxWeightG: row.maxWeightG,
    longevityWildY: row.longevityWildY,
    longevityCaptiveY: row.longevityCaptiveY,
    shapeDimorphism: row.shapeDimorphism,
    colourDimorphism: row.colourDimorphism,
    migration: row.migration,
    humanDanger: row.humanDanger,
    electrogenic: row.electrogenic,
    fisheries: row.fisheries,
    gameFish: row.gameFish,
    invasive: row.invasive,
    depthM: range(row.depthMinM, row.depthMaxM),
    commonDepthM: range(row.depthCommonMinM, row.depthCommonMaxM),
    water: {
      temperatureC: range(row.tempMinC, row.tempMaxC),
      ph: range(row.phMin, row.phMax),
      hardnessDh: range(row.hardnessMinDh, row.hardnessMaxDh),
    },
    texts: pickTexts(row.texts, locale),
    habitats: row.habitats.map(({ habitat }) => ({
      slug: habitat.slug,
      name: habitat.translations.find((translation) => translation.locale === locale)?.name ?? habitat.slug,
    })),
    countries: row.countries
      .map(({ status, country }) => ({
        id: country.id,
        iso2: country.iso2,
        names: { en: country.nameEn, pt: country.namePt },
        status,
      }))
      .sort((a, b) => a.names[locale].localeCompare(b.names[locale], locale)),
    regions: row.regions
      .map(({ status, region }) => ({ country: region.country.iso2, name: region.name, status }))
      .sort((a, b) => a.country.localeCompare(b.country) || a.name.localeCompare(b.name)),
    waterBodies: row.waterBodies
      .map(({ waterBody }) => ({ kind: waterBody.kind, name: localName(waterBody.name, waterBody.namePt) }))
      .sort((a, b) => a.name.localeCompare(b.name, locale)),
    diet: {
      category: row.diet?.category ?? null,
      strategy: row.diet?.strategy ?? null,
      trophicLevel: row.diet?.trophicLevel ?? null,
      items: row.foodItems.map(({ group, records }) => ({ group, records })),
    },
    reproduction: reproduction && {
      mode: reproduction.mode,
      fertilization: reproduction.fertilization,
      matingSystem: reproduction.matingSystem,
      guild: reproduction.guild,
      parentalCare: reproduction.parentalCare,
      spawningMonths: reproduction.spawningMonths,
      fecundity: range(reproduction.fecundityMin, reproduction.fecundityMax),
      maturityLengthCm: reproduction.maturityLengthCm,
      maturityAgeY: reproduction.maturityAgeY,
    },
    conservation: {
      category: conservation?.category ?? 'NE',
      assessedAt: day(conservation?.assessedAt ?? null),
      assessmentUrl:
        conservation?.iucnTaxonId && conservation.iucnAssessmentId
          ? `https://www.iucnredlist.org/species/${conservation.iucnTaxonId}/${conservation.iucnAssessmentId}`
          : null,
      trend: conservation?.trend ?? null,
      citesAppendix: conservation?.citesAppendix ?? null,
      cmsAppendix: conservation?.cmsAppendix ?? null,
      resilience: conservation?.resilience ?? null,
      fishingVulnerability: conservation?.fishingVulnerability ?? null,
      threats: row.threats.map(({ kind, sourceUrl }) => ({ kind, sourceUrl })),
    },
    aquarium: aquarium && {
      provenance: aquarium.provenance,
      trade: aquarium.trade,
      suitability: aquarium.suitability,
      difficulty: aquarium.difficulty,
      minTankLengthCm: aquarium.minTankLengthCm,
      minVolumeL: aquarium.minVolumeL,
      minGroup: aquarium.minGroup,
      temperament: aquarium.temperament,
      territorial: aquarium.territorial,
      finNipper: aquarium.finNipper,
      shrimpSafe: aquarium.shrimpSafe,
      plantSafe: aquarium.plantSafe,
      temperatureC: range(aquarium.tempMinC, aquarium.tempMaxC),
      ph: range(aquarium.phMin, aquarium.phMax),
      hardnessDh: range(aquarium.hardnessMinDh, aquarium.hardnessMaxDh),
      salinitySg: range(aquarium.salinityMinSg, aquarium.salinityMaxSg),
      filtration: aquarium.filtration,
      waterFlow: aquarium.waterFlow,
      lighting: aquarium.lighting,
      substrate: aquarium.substrate,
      waterChangeDays: aquarium.waterChangeDays,
      breedingDifficulty: aquarium.breedingDifficulty,
    },
    legends: row.legends.map(({ legend }) => ({ slug: legend.slug, names: { en: legend.nameEn, pt: legend.namePt } })),
    prices: row.prices.map(({ kind, min, max, currency, region, observedAt, sourceName, sourceUrl }) => ({
      kind,
      min: Number(min),
      max: Number(max),
      currency,
      region,
      observedAt: day(observedAt)!,
      sourceName,
      sourceUrl,
    })),
    notices: noticesOf(row),
    images: row.images.filter((image) => image.kind === 'PHOTO').map(toImage),
    references: toReferences(row.references),
    quality: {
      completeness: row.completeness,
      confidence: row.confidence,
      missingFields: row.missingFields,
      sourceUpdatedAt: day(row.sourceUpdatedAt),
    },
    externalIds: {
      // The id tells the origin of the species: see FishSpecies in the schema.
      fishbase: row.id < 5_000_000 ? row.id : null,
      sealifebase: row.id > 5_000_000 && row.id < 9_000_000 ? row.id - 5_000_000 : null,
      gbif: row.gbifId,
      inaturalist: row.inaturalistId,
      worms: row.wormsId,
      wikidata: row.wikidataId,
    },
    updatedAt: row.updatedAt.toISOString(),
  };
}
