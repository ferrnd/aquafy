import { describe, expect, it } from 'vitest';
import { checkCompatibility, sharedRange, type Candidate } from '../src/compatibility/compatibility.js';

const tetra: Candidate = {
  id: 1,
  waters: ['FRESH'],
  maxLengthCm: 4,
  temperature: { min: 22, max: 27 },
  ph: { min: 5, max: 7.5 },
  hardness: { min: 1, max: 12 },
  temperament: 'PEACEFUL',
  territorial: false,
  finNipper: false,
  minVolumeL: 54,
  minGroup: 8,
  suitability: 'SUITABLE',
  diet: 'OMNIVORE',
  eats: [],
};
const levelsOf = (result: ReturnType<typeof checkCompatibility>, rule: string) =>
  result.findings.filter((finding) => finding.rule === rule).map((finding) => finding.level);

describe('sharedRange', () => {
  it('intersects ranges', () => {
    expect(sharedRange([{ min: 20, max: 26 }, { min: 24, max: 30 }])).toEqual({ min: 24, max: 26 });
    expect(sharedRange([{ min: 10, max: 18 }, { min: 24, max: 30 }])).toBe('none');
    expect(sharedRange([{ min: null, max: 18 }, { min: 24, max: 30 }])).toBe('unknown');
  });
});

describe('checkCompatibility', () => {
  it('accepts peaceful fishes with the same needs', () => {
    const result = checkCompatibility([tetra, { ...tetra, id: 2, minVolumeL: 72 }], 100);
    expect(result.verdict).toBe('COMPATIBLE');
    expect(result.minVolumeL).toBe(72);
    expect(levelsOf(result, 'GROUP')).toEqual(['INFO', 'INFO']);
  });

  it('separates fresh water from salt water', () => {
    const result = checkCompatibility([tetra, { ...tetra, id: 2, waters: ['SALT'] }]);
    expect(result.verdict).toBe('INCOMPATIBLE');
    expect(levelsOf(result, 'WATER')).toEqual(['CONFLICT']);
  });

  it('protects small fishes from large carnivores', () => {
    const oscar: Candidate = { ...tetra, id: 2, maxLengthCm: 45, diet: 'CARNIVORE' };
    expect(levelsOf(checkCompatibility([tetra, oscar]), 'PREDATION')).toEqual(['CONFLICT']);
    const giantHerbivore: Candidate = { ...oscar, diet: 'HERBIVORE' };
    expect(levelsOf(checkCompatibility([tetra, giantHerbivore]), 'SIZE')).toEqual(['CAUTION']);
  });

  it('uses recorded predation even when sizes are close', () => {
    expect(levelsOf(checkCompatibility([tetra, { ...tetra, id: 2, eats: [1] }]), 'PREDATION')).toEqual(['CONFLICT']);
  });

  it('never calls a pair compatible when data is missing', () => {
    const unknown: Candidate = { ...tetra, id: 2, temperature: { min: null, max: null }, temperament: null };
    expect(checkCompatibility([tetra, unknown]).verdict).toBe('INSUFFICIENT_DATA');
  });

  it('flags a tank below the minimum volume', () => {
    const result = checkCompatibility([tetra, { ...tetra, id: 2 }], 30);
    expect(result.verdict).toBe('INCOMPATIBLE');
    expect(levelsOf(result, 'VOLUME')).toEqual(['CONFLICT', 'CONFLICT']);
  });
});
