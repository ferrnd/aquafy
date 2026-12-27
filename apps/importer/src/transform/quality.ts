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
