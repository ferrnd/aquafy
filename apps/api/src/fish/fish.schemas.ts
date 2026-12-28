import {
  AnimalGroup,
  AquariumSuitability,
  AquariumTrade,
  BodyShape,
  Climate,
  Confidence,
  Continent,
  DietCategory,
  Difficulty,
  Electrogenic,
  FeedingStrategy,
  Fertilization,
  FisheriesImportance,
  HumanDanger,
  Intensity,
  IucnCategory,
  LifeStage,
  MatingSystem,
  Migration,
  OccurrenceStatus,
  ParentalCare,
  PopulationTrend,
  PriceKind,
  ReproductiveGuild,
  ReproductiveMode,
  Resilience,
  SexualDimorphism,
  Substrate,
  Temperament,
  TextProvenance,
  TextSection,
  ThreatKind,
  WaterBodyKind,
  WaterZone,
} from '@aquafy/database';
import { z } from 'zod';
import { flag, list, localeQuery, names, pageQuery } from '../common/schemas.js';

export const Water = z.enum(['FRESH', 'BRACKISH', 'SALT']);
export const THREATENED = ['CR', 'EN', 'VU'] as const satisfies IucnCategory[];

// ------------------------------------------------------------------- queries

export const SORTS = ['popularity', 'name', '-name', 'scientificName', '-scientificName', 'length', '-length', 'recent', 'price', '-price'] as const;

const slug = z.string().trim().toLowerCase().max(60);
const measure = z.coerce.number().min(0).max(1_000_000).optional();

export const fishFilters = localeQuery.extend({
  q: z.string().trim().max(100).optional().describe('Words that must appear in any common name, scientific name, synonym or family'),
  ids: list(z.coerce.number().int().positive()).describe('Only these species, up to 50'),
  group: list(z.enum(AnimalGroup)).describe('Fishes, mammals, jellyfishes and so on'),
  extinct: flag.describe('Only species that no longer exist, or no longer in the wild'),
  water: list(Water),
  family: list(slug).describe('Family names, such as cichlidae'),
  order: list(slug).describe('Order names, such as characiformes'),
  habitat: list(slug).describe('Habitat slugs, listed at /habitats'),
  country: list(z.string().trim().toUpperCase().length(2)).describe('ISO 3166-1 alpha-2 codes where the species occurs'),
  continent: list(z.enum(Continent)),
  native: flag.describe('With a country or continent, leaves out species introduced there'),
  endemic: flag.describe('Only species restricted to a single country'),
  iucn: list(z.enum(IucnCategory)),
  threatened: flag.describe('Only species assessed as CR, EN or VU'),
  climate: list(z.enum(Climate)),
  zone: list(z.enum(WaterZone)),
  diet: list(z.enum(DietCategory)),
  difficulty: list(z.enum(Difficulty)),
  suitability: list(z.enum(AquariumSuitability)),
  temperament: list(z.enum(Temperament)),
  minLength: measure.describe('Maximum recorded length, in centimetres'),
  maxLength: measure.describe('Maximum recorded length, in centimetres'),
  maxVolume: measure.describe('Largest tank available, in litres'),
  minPrice: measure.describe('Observed price of the fish, in BRL'),
  maxPrice: measure.describe('Observed price of the fish, in BRL'),
  withPhotos: flag,
  withCutout: flag,
  featured: flag,
  invasive: flag,
});
export type FishFilters = z.output<typeof fishFilters>;

export const fishQuery = z.object({
  ...fishFilters.shape,
  ...pageQuery.shape,
  sort: z.enum(SORTS).default('popularity'),
});
export type FishQuery = z.output<typeof fishQuery>;

export const searchQuery = localeQuery.extend({
  q: z.string().trim().min(1).max(100),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const compareQuery = localeQuery.extend({
  ids: list(z.coerce.number().int().positive()).pipe(z.array(z.number()).min(2).max(4)),
});

// ----------------------------------------------------------------- responses

const nullable = z.number().nullable();
const range = z.object({ min: nullable, max: nullable });

export const image = z
  .object({
    url: z.string(),
    width: z.int().nullable(),
    height: z.int().nullable(),
    author: z.string(),
    license: z.string(),
    licenseUrl: z.string().nullable(),
    sourceName: z.string(),
    sourceUrl: z.string(),
    place: z.string().nullable(),
    latitude: nullable,
    longitude: nullable,
    takenAt: z.string().nullable(),
    lifeStage: z.enum(LifeStage).nullable(),
    color: z.string().nullable().describe('Main color of a cutout, as #rrggbb. Null for photos'),
    isDrawing: z.boolean().describe('True for drawings, such as the reconstruction of a prehistoric animal'),
  })
  .meta({ id: 'Image' });

const familyRef = z.object({ name: z.string(), names });

export const fishCard = z
  .object({
    id: z.int(),
    code: z.string().describe('Aquafy catalogue number'),
    slug: z.string(),
    scientificName: z.string(),
    names,
    family: familyRef,
    group: z.enum(AnimalGroup),
    lived: z
      .object({ fromMa: z.number(), toMa: z.number() })
      .nullable()
      .describe('Prehistoric species only: first and last fossils, in millions of years ago'),
    waters: z.array(Water),
    bodyShape: z.enum(BodyShape).nullable(),
    climate: z.enum(Climate).nullable(),
    zone: z.enum(WaterZone).nullable(),
    maxLengthCm: nullable.describe('Largest individual on record'),
    typicalLength: z
      .object({ cm: z.number(), basis: z.enum(['COMMON', 'MATURITY', 'MAXIMUM']) })
      .nullable()
      .describe('Size to draw the species at: the common length, or the length at maturity when that is larger or the only one known. MAXIMUM means that only the record is known'),
    lengthType: z.string().nullable(),
    iucn: z.enum(IucnCategory),
    suitability: z.enum(AquariumSuitability).nullable(),
    difficulty: z.enum(Difficulty).nullable(),
    cutout: image.nullable().describe('Transparent picture of the animal: a photo, or a reconstruction of a prehistoric species. Null when no reliable one exists'),
    photo: image.nullable().describe('Best photo of a species without a cutout'),
  })
  .meta({ id: 'FishCard' });
export type FishCard = z.output<typeof fishCard>;

export const foodLink = z
  .object({
    scientificName: z.string(),
    group: z.string().nullable(),
    fish: fishCard.nullable().describe('Null when the animal is not in the catalogue'),
  })
  .meta({ id: 'FoodWebLink' });

export const foodWeb = z
  .object({
    predators: z.array(foodLink),
    predatorsTotal: z.int(),
    prey: z.array(foodLink),
    preyTotal: z.int(),
  })
  .meta({ id: 'FoodWeb' });

const price = z
  .object({
    kind: z.enum(PriceKind),
    min: z.number(),
    max: z.number(),
    currency: z.string(),
    region: z.string(),
    observedAt: z.string(),
    sourceName: z.string(),
    sourceUrl: z.string(),
  })
  .meta({ id: 'Price' });

export const NOTICES = ['CITES', 'THREATENED', 'INVASIVE', 'DANGEROUS'] as const;

export const fishDetail = z
  .object({
    ...fishCard.shape,
    authorship: z.string().nullable(),
    taxonomy: z.object({
      class: z.string(),
      order: z.string(),
      family: z.string(),
      subfamily: z.string().nullable(),
      genus: z.string(),
    }),
    commonNames: z.object({ en: z.array(z.string()), pt: z.array(z.string()) }),
    synonyms: z.array(z.object({ name: z.string(), authorship: z.string().nullable() })),
    commonLengthCm: nullable,
    maxWeightG: nullable,
    longevityWildY: nullable,
    longevityCaptiveY: nullable,
    shapeDimorphism: z.enum(SexualDimorphism).nullable(),
    colourDimorphism: z.enum(SexualDimorphism).nullable(),
    migration: z.enum(Migration).nullable(),
    humanDanger: z.enum(HumanDanger).nullable(),
    electrogenic: z.enum(Electrogenic).nullable(),
    fisheries: z.enum(FisheriesImportance).nullable(),
    gameFish: z.boolean(),
    invasive: z.boolean(),
    depthM: range,
    commonDepthM: range,
    water: z.object({ temperatureC: range, ph: range, hardnessDh: range }).describe('Conditions recorded in the wild'),
    texts: z.array(
      z.object({
        section: z.enum(TextSection),
        locale: z.enum(['en', 'pt']).describe('Falls back to English when there is no text in the requested language'),
        provenance: z.enum(TextProvenance),
        body: z.string(),
        sourceUrl: z.string().nullable(),
        license: z.string().nullable(),
        original: z
          .object({ provenance: z.enum(TextProvenance), locale: z.enum(['en', 'pt']), body: z.string() })
          .nullable()
          .describe('The text that a machine translation was made from'),
      }),
    ),
    habitats: z.array(z.object({ slug: z.string(), name: z.string() })),
    countries: z.array(z.object({ id: z.int(), iso2: z.string(), names: z.object({ en: z.string(), pt: z.string() }), status: z.enum(OccurrenceStatus) })),
    regions: z.array(z.object({ country: z.string(), name: z.string(), status: z.enum(OccurrenceStatus) })),
    waterBodies: z.array(z.object({ kind: z.enum(WaterBodyKind), name: z.string() })),
    diet: z.object({
      category: z.enum(DietCategory).nullable(),
      strategy: z.enum(FeedingStrategy).nullable(),
      trophicLevel: nullable,
      items: z.array(z.object({ group: z.string(), records: z.int() })),
    }),
    reproduction: z
      .object({
        mode: z.enum(ReproductiveMode).nullable(),
        fertilization: z.enum(Fertilization).nullable(),
        matingSystem: z.enum(MatingSystem).nullable(),
        guild: z.enum(ReproductiveGuild).nullable(),
        parentalCare: z.enum(ParentalCare).nullable(),
        spawningMonths: z.array(z.int()),
        fecundity: range,
        maturityLengthCm: nullable,
        maturityAgeY: nullable,
      })
      .nullable(),
    conservation: z.object({
      category: z.enum(IucnCategory),
      assessedAt: z.string().nullable(),
      assessmentUrl: z.string().nullable(),
      trend: z.enum(PopulationTrend).nullable(),
      citesAppendix: z.string().nullable(),
      cmsAppendix: z.string().nullable(),
      resilience: z.enum(Resilience).nullable(),
      fishingVulnerability: nullable,
      threats: z.array(z.object({ kind: z.enum(ThreatKind), sourceUrl: z.string() })),
    }),
    aquarium: z
      .object({
        provenance: z.enum(TextProvenance),
        trade: z.enum(AquariumTrade).nullable(),
        suitability: z.enum(AquariumSuitability).nullable(),
        difficulty: z.enum(Difficulty).nullable(),
        minTankLengthCm: nullable,
        minVolumeL: nullable,
        minGroup: nullable,
        temperament: z.enum(Temperament).nullable(),
        territorial: z.boolean().nullable(),
        finNipper: z.boolean().nullable(),
        shrimpSafe: z.boolean().nullable(),
        plantSafe: z.boolean().nullable(),
        temperatureC: range,
        ph: range,
        hardnessDh: range,
        salinitySg: range,
        filtration: z.enum(Intensity).nullable(),
        waterFlow: z.enum(Intensity).nullable(),
        lighting: z.enum(Intensity).nullable(),
        substrate: z.enum(Substrate).nullable(),
        waterChangeDays: nullable,
        breedingDifficulty: z.enum(Difficulty).nullable(),
      })
      .nullable(),
    legends: z.array(z.object({ slug: z.string(), names: z.object({ en: z.string(), pt: z.string() }) })).describe('Legends this animal may have inspired'),
    prices: z.array(price),
    notices: z.array(z.enum(NOTICES)).describe('Legal and safety warnings that apply to keeping or trading the species'),
    images: z.array(image).describe('Photos of live animals, for the gallery'),
    references: z.array(z.object({ id: z.int(), topics: z.array(z.string()), citation: z.string(), title: z.string().nullable(), year: z.int().nullable(), doi: z.string().nullable() })),
    quality: z.object({
      completeness: z.int(),
      confidence: z.enum(Confidence),
      missingFields: z.array(z.string()),
      sourceUpdatedAt: z.string().nullable(),
    }),
    externalIds: z.object({ fishbase: z.int().nullable(), sealifebase: z.int().nullable(), gbif: z.int().nullable(), inaturalist: z.int().nullable(), worms: z.int().nullable(), wikidata: z.string().nullable() }),
    updatedAt: z.string(),
  })
  .meta({ id: 'FishDetail' });
export type FishDetail = z.output<typeof fishDetail>;

// -------------------------------------------------------------------- writes

const positive = z.number().positive().nullable();

export const fishInput = z
  .strictObject({
    scientificName: z.string().trim().regex(/^[A-Z][a-z-]+ [a-z][a-z-]+$/),
    family: slug.describe('Name of an existing family'),
    authorship: z.string().trim().max(200).nullable(),
    nameEn: z.string().trim().min(1).max(120).nullable(),
    namePt: z.string().trim().min(1).max(120).nullable(),
    waters: z.array(Water).min(1),
    bodyShape: z.enum(BodyShape).nullable(),
    climate: z.enum(Climate).nullable(),
    zone: z.enum(WaterZone).nullable(),
    maxLengthCm: positive,
    maxWeightG: positive,
    depthMinM: z.number().min(0).nullable(),
    depthMaxM: z.number().min(0).nullable(),
    tempMinC: z.number().min(-3).max(50).nullable(),
    tempMaxC: z.number().min(-3).max(50).nullable(),
    phMin: z.number().min(0).max(14).nullable(),
    phMax: z.number().min(0).max(14).nullable(),
    invasive: z.boolean(),
    featured: z.boolean(),
    iucn: z.enum(IucnCategory),
    habitats: z.array(slug).max(15),
  })
  .partial();

const ordered = (input: z.output<typeof fishInput>) =>
  (['depth', 'temp', 'ph'] as const).every((key) => {
    const [min, max] = {
      depth: [input.depthMinM, input.depthMaxM],
      temp: [input.tempMinC, input.tempMaxC],
      ph: [input.phMin, input.phMax],
    }[key];
    return min == null || max == null || min <= max;
  });

export const createFish = fishInput.required({ scientificName: true, family: true, waters: true }).refine(ordered);
export const updateFish = fishInput.refine(ordered);
export type FishInput = z.output<typeof updateFish>;
