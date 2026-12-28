import { describe, expect, it } from 'vitest';
import { typicalLength } from '../src/fish/fish.mapper.js';

describe('typicalLength', () => {
  it('prefers the common length to the record', () => {
    expect(typicalLength(450, 200, 170)).toEqual({ cm: 200, basis: 'COMMON' });
  });

  it('uses maturity when it is the only one known, or when the common length is of young fishes', () => {
    expect(typicalLength(640, null, 390)).toEqual({ cm: 390, basis: 'MATURITY' });
    expect(typicalLength(150, 10.7, 67.5)).toEqual({ cm: 67.5, basis: 'MATURITY' });
  });

  it('falls back to the record, and ignores lengths above it', () => {
    expect(typicalLength(50, null, null)).toEqual({ cm: 50, basis: 'MAXIMUM' });
    expect(typicalLength(50, 80, null)).toEqual({ cm: 50, basis: 'MAXIMUM' });
    expect(typicalLength(null, null, null)).toBeNull();
  });
});
