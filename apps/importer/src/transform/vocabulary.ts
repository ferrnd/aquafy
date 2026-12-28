/**
 * Maps the free-form vocabulary of FishBase to the enums of the Aquafy schema.
 * Unknown values become null: a gap is shown as a gap, never guessed.
 */
function mapper<T extends string>(table: Record<string, T>) {
  return (value: unknown): T | null => table[String(value ?? '').trim().toLowerCase()] ?? null;
}

export const bodyShape = mapper({
  'fusiform / normal': 'FUSIFORM',
  elongated: 'ELONGATED',
  'eel-like': 'EEL_LIKE',
  'short and / or deep': 'SHORT_DEEP',
  other: 'OTHER',
  'other (see remarks)': 'OTHER',
});

export const waterZone = mapper({
  pelagic: 'PELAGIC',
  'pelagic-neritic': 'PELAGIC_NERITIC',
  'pelagic-oceanic': 'PELAGIC_OCEANIC',
  benthopelagic: 'BENTHOPELAGIC',
  demersal: 'DEMERSAL',
  // SeaLifeBase: lives on the bottom, a narrower case of the same zone.
  benthic: 'DEMERSAL',
  'reef-associated': 'REEF_ASSOCIATED',
  bathypelagic: 'BATHYPELAGIC',
  bathydemersal: 'BATHYDEMERSAL',
});

export const climate = mapper({
  tropical: 'TROPICAL',
  subtropical: 'SUBTROPICAL',
  temperate: 'TEMPERATE',
  boreal: 'BOREAL',
  polar: 'POLAR',
  'deep-water': 'DEEP_WATER',
  'high altitude': 'HIGH_ALTITUDE',
});

export const migration = mapper({
  'non-migratory': 'NON_MIGRATORY',
  oceanodromous: 'OCEANODROMOUS',
  potamodromous: 'POTAMODROMOUS',
  amphidromous: 'AMPHIDROMOUS',
  anadromous: 'ANADROMOUS',
  catadromous: 'CATADROMOUS',
});

export const humanDanger = mapper({
  harmless: 'HARMLESS',
  traumatogenic: 'TRAUMATOGENIC',
  venomous: 'VENOMOUS',
  'reports of ciguatera poisoning': 'CIGUATERA',
  'poisonous to eat': 'POISONOUS_TO_EAT',
  'potential pest': 'POTENTIAL_PEST',
  other: 'OTHER',
});

export const electrogenic = mapper({
  'no special ability': 'NONE',
  'electrosensing only': 'SENSING_ONLY',
  'weakly discharging': 'WEAK_DISCHARGE',
  'strongly discharging': 'STRONG_DISCHARGE',
});

export const fisheries = mapper({
  'highly commercial': 'HIGHLY_COMMERCIAL',
  commercial: 'COMMERCIAL',
  'minor commercial': 'MINOR_COMMERCIAL',
  'subsistence fisheries': 'SUBSISTENCE',
  bycatch: 'BYCATCH',
  'of potential interest': 'POTENTIAL',
  'of no interest': 'NONE',
});

export const dimorphism = mapper({
  'males alike females': 'NONE',
  'always different morphology between mature adults': 'ALWAYS',
  'always different colors between mature adults': 'ALWAYS',
  'different colors in mature adults only': 'ALWAYS',
  'different morphology during breeding season only': 'BREEDING_SEASON',
  'different colors during breeding season only': 'BREEDING_SEASON',
  'different morphology in juveniles and adults': 'JUVENILES_AND_ADULTS',
  'different colors in juveniles and adults': 'JUVENILES_AND_ADULTS',
});

const iucnCodes = mapper({
  ex: 'EX',
  ew: 'EW',
  cr: 'CR',
  en: 'EN',
  vu: 'VU',
  nt: 'NT',
  'lr/nt': 'NT',
  lc: 'LC',
  'lr/lc': 'LC',
  dd: 'DD',
});
export const iucnCategory = (value: unknown) => iucnCodes(value) ?? 'NE';

export const resilience = mapper({
  high: 'HIGH',
  medium: 'MEDIUM',
  low: 'LOW',
  'very low': 'VERY_LOW',
});

export const citesAppendix = mapper({ 'appendix i': 'I', 'appendix ii': 'II', 'appendix iii': 'III' });
export const cmsAppendix = mapper({ 'appendix i': 'I', 'appendix ii': 'II', 'appendix i & ii': 'I/II' });

export const reproductiveMode = mapper({
  dioecism: 'SEPARATE_SEXES',
  protogyny: 'PROTOGYNY',
  protandry: 'PROTANDRY',
  'true hermaphroditism': 'HERMAPHRODITISM',
  parthenogenesis: 'PARTHENOGENESIS',
});

export const fertilization = mapper({
  external: 'EXTERNAL',
  'internal (oviduct)': 'INTERNAL',
  'in brood pouch or similar structure': 'BROOD_POUCH',
  'in mouth': 'MOUTH',
  other: 'OTHER',
});

export const matingSystem = mapper({
  monogamy: 'MONOGAMY',
  polygyny: 'POLYGYNY',
  polyandry: 'POLYANDRY',
  promiscuity: 'PROMISCUITY',
});

const guildDetail = mapper({
  'open water/substratum egg scatterers': 'OPEN_SPAWNER',
  'brood hiders': 'BROOD_HIDER',
  'clutch tenders': 'CLUTCH_TENDER',
  nesters: 'NESTER',
  'external brooders': 'EXTERNAL_BROODER',
  'internal live bearers': 'LIVE_BEARER',
});
const guildGroup = mapper({ nonguarders: 'NON_GUARDER', guarders: 'GUARDER', bearers: 'BEARER' });
/** Prefers the detailed guild and falls back to the broad group. */
export const reproductiveGuild = (detail: unknown, group: unknown) => guildDetail(detail) ?? guildGroup(group);

export const parentalCare = mapper({
  none: 'NONE',
  paternal: 'PATERNAL',
  maternal: 'MATERNAL',
  biparental: 'BIPARENTAL',
});

export const feedingStrategy = mapper({
  'hunting macrofauna (predator)': 'HUNTER',
  'grazing on aquatic plants': 'GRAZER',
  'selective plankton feeding': 'PLANKTON_SELECTOR',
  'filtering plankton': 'FILTER_FEEDER',
  'browsing on substrate': 'SUBSTRATE_BROWSER',
  'feeding on a host (parasite)': 'PARASITE',
  'picking parasites off a host (cleaner)': 'CLEANER',
  'feeding on dead animals (scavenger)': 'SCAVENGER',
  variable: 'VARIABLE',
  other: 'OTHER',
});

export const occurrenceStatus = mapper({
  native: 'NATIVE',
  endemic: 'ENDEMIC',
  introduced: 'INTRODUCED',
  established: 'INTRODUCED',
  questionable: 'QUESTIONABLE',
  extirpated: 'EXTIRPATED',
  stray: 'STRAY',
  'not established': 'NOT_ESTABLISHED',
});

export const aquariumTrade = mapper({
  'highly commercial': 'HIGHLY_COMMERCIAL',
  commercial: 'COMMERCIAL',
  'public aquariums': 'PUBLIC_AQUARIUM',
  'show aquarium': 'PUBLIC_AQUARIUM',
  potential: 'POTENTIAL',
});

export const continent = mapper({
  africa: 'AFRICA',
  antarctica: 'ANTARCTICA',
  subantarctica: 'ANTARCTICA',
  asia: 'ASIA',
  europe: 'EUROPE',
  'north america': 'NORTH_AMERICA',
  oceania: 'OCEANIA',
  'south america': 'SOUTH_AMERICA',
});

/** FishBase food groups, normalised to the slugs the interface translates. */
export const foodGroup = mapper({
  'benth. crust.': 'benthic-crustaceans',
  finfish: 'fishes',
  'plank. crust.': 'planktonic-crustaceans',
  insects: 'insects',
  mollusks: 'molluscs',
  'other plants': 'plants-and-algae',
  worms: 'worms',
  phytoplankton: 'phytoplankton',
  'other plank. invertebrates': 'planktonic-invertebrates',
  'other benth. invertebrates': 'benthic-invertebrates',
  cephalopods: 'cephalopods',
  detritus: 'detritus',
  echinoderms: 'echinoderms',
  'fish (early stages)': 'fish-eggs-and-larvae',
  'other terrest. invertebrates': 'terrestrial-invertebrates',
  'sponges/tunicates': 'sponges-and-tunicates',
  cnidarians: 'corals-and-anemones',
  'jellyfish/hydroids': 'jellyfish',
  mammals: 'mammals',
  herps: 'amphibians-and-reptiles',
  birds: 'birds',
});

export const predatorGroup = mapper({
  'bony fish': 'bony-fishes',
  'sharks/rays': 'sharks-and-rays',
  'sea birds': 'sea-birds',
  'shore birds': 'shore-birds',
  'whales/dolphins': 'whales-and-dolphins',
  'seals/sea lions': 'seals-and-sea-lions',
  'squids/cuttlefish': 'squids-and-cuttlefish',
  insects: 'insects',
  'jellyfish/hydroids': 'jellyfish',
  snakes: 'reptiles',
  turtles: 'reptiles',
  'toads/frogs': 'amphibians',
  'salamanders/newts': 'amphibians',
});

/**
 * Diet category from the FishBase feeding type and herbivory class. The class
 * is defined there by trophic level: 2-2.19 plants, 2.2-2.79 mixed, 2.8+ animals.
 */
export function dietCategory(feedingType: unknown, herbivory: unknown, detritusShare: number) {
  const type = String(feedingType ?? '');
  if (/plankton/.test(type)) return 'PLANKTIVORE';
  const level = String(herbivory ?? '') || type;
  if (level.startsWith('mainly animals') || type.startsWith('hunting macrofauna')) return 'CARNIVORE';
  if (level.startsWith('plants/detritus+animals')) return 'OMNIVORE';
  if (level.startsWith('mainly plants')) return detritusShare > 0.5 ? 'DETRITIVORE' : 'HERBIVORE';
  return null;
}
