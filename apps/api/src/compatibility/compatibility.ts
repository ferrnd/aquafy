import type { DietCategory, Temperament } from '@aquafy/database';

/** Rules are educational. Unknown data is reported instead of being guessed. */
export interface Candidate {
  id: number;
  waters: string[];
  maxLengthCm: number | null;
  temperature: Range;
  ph: Range;
  hardness: Range;
  temperament: Temperament | null;
  territorial: boolean | null;
  finNipper: boolean | null;
  minVolumeL: number | null;
  minGroup: number | null;
  suitability: string | null;
  diet: DietCategory | null;
  /** Species of the selection that it is known to eat. */
  eats: number[];
}
export interface Range {
  min: number | null;
  max: number | null;
}

export const RULES = [
  'WATER',
  'TEMPERATURE',
  'PH',
  'HARDNESS',
  'PREDATION',
  'SIZE',
  'TEMPERAMENT',
  'TERRITORY',
  'FIN_NIPPING',
  'SUITABILITY',
  'VOLUME',
  'GROUP',
] as const;
export const LEVELS = ['CONFLICT', 'CAUTION', 'INFO', 'UNKNOWN'] as const;
export const VERDICTS = ['INCOMPATIBLE', 'CAUTION', 'COMPATIBLE', 'INSUFFICIENT_DATA'] as const;

export interface Finding {
  rule: (typeof RULES)[number];
  level: (typeof LEVELS)[number];
  species: number[];
  /** Numbers the message needs, such as the shared temperature range. */
  values: Record<string, number>;
}

/** A hunter this many times longer than another fish usually treats it as food. */
const PREY_RATIO = 3;
/** Peaceful fishes with small mouths only matter to much smaller ones. */
const SIZE_RATIO = 5;

export function sharedRange(ranges: Range[]): Range | 'none' | 'unknown' {
  if (ranges.some((range) => range.min === null || range.max === null)) return 'unknown';
  const min = Math.max(...ranges.map((range) => range.min!));
  const max = Math.min(...ranges.map((range) => range.max!));
  return min > max ? 'none' : { min, max };
}

export function checkCompatibility(species: Candidate[], volumeL?: number) {
  const findings: Finding[] = [];
  const add = (rule: Finding['rule'], level: Finding['level'], ids: number[], values: Record<string, number> = {}) =>
    findings.push({ rule, level, species: ids, values });

  const conditions = {
    TEMPERATURE: sharedRange(species.map((fish) => fish.temperature)),
    PH: sharedRange(species.map((fish) => fish.ph)),
    HARDNESS: sharedRange(species.map((fish) => fish.hardness)),
  };

  species.forEach((a, index) => {
    for (const b of species.slice(index + 1)) {
      const pair = [a.id, b.id];
      const sameWater = a.waters.some((water) => b.waters.includes(water));
      if (!sameWater) add('WATER', 'CONFLICT', pair);

      for (const [rule, key, severe] of [
        ['TEMPERATURE', 'temperature', true],
        ['PH', 'ph', true],
        ['HARDNESS', 'hardness', false],
      ] as const) {
        const shared = sharedRange([a[key], b[key]]);
        // Hardness means little in sea water, where salinity sets the chemistry.
        if (rule !== 'TEMPERATURE' && !(a.waters.includes('FRESH') && b.waters.includes('FRESH'))) continue;
        if (shared === 'unknown') add(rule, 'UNKNOWN', pair);
        else if (shared === 'none') add(rule, severe ? 'CONFLICT' : 'CAUTION', pair);
      }

      const [large, small] = (a.maxLengthCm ?? 0) >= (b.maxLengthCm ?? 0) ? [a, b] : [b, a];
      const ratio = large.maxLengthCm && small.maxLengthCm ? large.maxLengthCm / small.maxLengthCm : null;
      const hunts = large.diet === 'CARNIVORE' || large.temperament === 'AGGRESSIVE';
      if (a.eats.includes(b.id) || b.eats.includes(a.id)) add('PREDATION', 'CONFLICT', pair);
      else if (ratio === null) add('SIZE', 'UNKNOWN', pair);
      else if (ratio >= (hunts ? PREY_RATIO : SIZE_RATIO)) {
        add(hunts ? 'PREDATION' : 'SIZE', hunts ? 'CONFLICT' : 'CAUTION', [large.id, small.id], {
          ratio: Math.round(ratio * 10) / 10,
        });
      }

      const tempers = [a.temperament, b.temperament];
      if (tempers.includes('AGGRESSIVE')) add('TEMPERAMENT', 'CONFLICT', pair);
      else if (tempers.includes(null)) add('TEMPERAMENT', 'UNKNOWN', pair);
      else if (tempers.includes('SEMI_AGGRESSIVE')) add('TEMPERAMENT', 'CAUTION', pair);
      if (a.territorial && b.territorial) add('TERRITORY', 'CAUTION', pair);
    }
  });

  for (const fish of species) {
    if (fish.finNipper) add('FIN_NIPPING', 'CAUTION', [fish.id]);
    if (fish.suitability === 'PUBLIC_AQUARIUM' || fish.suitability === 'UNSUITABLE') {
      add('SUITABILITY', 'CONFLICT', [fish.id]);
    } else if (fish.suitability === 'EXPERT_ONLY') add('SUITABILITY', 'CAUTION', [fish.id]);
    if (fish.minGroup && fish.minGroup > 1) add('GROUP', 'INFO', [fish.id], { minimum: fish.minGroup });
    if (fish.minVolumeL === null) add('VOLUME', 'UNKNOWN', [fish.id]);
    else if (volumeL !== undefined && volumeL < fish.minVolumeL) {
      add('VOLUME', 'CONFLICT', [fish.id], { minimum: fish.minVolumeL });
    }
  }

  const has = (level: Finding['level']) => findings.some((finding) => finding.level === level);
  const verdict: (typeof VERDICTS)[number] = has('CONFLICT')
    ? 'INCOMPATIBLE'
    : has('UNKNOWN')
      ? 'INSUFFICIENT_DATA'
      : has('CAUTION')
        ? 'CAUTION'
        : 'COMPATIBLE';
  const shared = (range: Range | 'none' | 'unknown') => (typeof range === 'string' ? null : range);
  const volumes = species.flatMap((fish) => fish.minVolumeL ?? []);
  return {
    verdict,
    findings: findings.sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level)),
    shared: {
      temperatureC: shared(conditions.TEMPERATURE),
      ph: shared(conditions.PH),
      hardnessDh: shared(conditions.HARDNESS),
    },
    minVolumeL: volumes.length ? Math.max(...volumes) : null,
  };
}
