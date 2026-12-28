type Confidence = 'HIGH' | 'MEDIUM' | 'LOW';

/**
 * Scores how much of a record is filled in. `facts` holds one flag for each
 * tracked group of facts; the ones without data are listed as open research.
 */
export function assess(facts: Record<string, boolean>, citedWorks: number) {
  const names = Object.keys(facts);
  const missingFields = names.filter((name) => !facts[name]);
  const completeness = Math.round((100 * (names.length - missingFields.length)) / names.length);
  const confidence: Confidence =
    completeness >= 75 && citedWorks >= 8 ? 'HIGH' : completeness >= 45 && citedWorks >= 3 ? 'MEDIUM' : 'LOW';
  return { completeness, confidence, missingFields };
}

/**
 * An adult length that fits the record of the species, or null. The sources hold some in
 * the wrong unit (an alligator adult at 1.8 cm, a turtle of 9 km) and some of young fishes.
 */
export const credibleLength = (cm: number | null, maxLengthCm: number | null) =>
  cm && maxLengthCm && (cm > maxLengthCm || cm < maxLengthCm / 10) ? null : cm;
