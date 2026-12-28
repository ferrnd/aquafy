import { describe, expect, it } from 'vitest';
import type { FishCard } from './client-api';
import { depthPosition, describeSize, fitsPicture, formatLength, formatRange, formatWeight, scaleBar, widthPerLength } from './measure';
import { photoLoader } from './photo';

const format = (value: number, options?: Intl.NumberFormatOptions) => new Intl.NumberFormat('en', options).format(value);

describe('measures', () => {
  it('picks readable units', () => {
    expect(formatLength(2.2, format)).toBe('2.2 cm');
    expect(formatLength(1700, format)).toBe('17 m');
    expect(formatWeight(0.4, format)).toBe('0.4 g');
    expect(formatWeight(31400, format)).toBe('31.4 kg');
    expect(formatWeight(34_000_000, format)).toBe('34 t');
  });

  it('formats ranges and gaps', () => {
    expect(formatRange({ min: 24, max: 28 }, '°C', format)).toBe('24–28 °C');
    expect(formatRange({ min: null, max: 7 }, '', format)).toBe('7');
    expect(formatRange({ min: null, max: null }, '°C', format)).toBeNull();
  });

  it('draws scale bars shorter than the fish', () => {
    expect(scaleBar(2.2)).toEqual({ cm: 0.5, share: 0.5 / 2.2 });
    expect(scaleBar(30).cm).toBe(10);
    expect(scaleBar(1700).cm).toBe(500);
  });

  const animal = (width: number, height: number, rest = {}) =>
    ({ group: 'FISH', bodyShape: null, lengthType: 'TL', family: { name: 'Cichlidae' }, cutout: { width, height }, ...rest }) as FishCard;

  it('measures standing animals by their height', () => {
    expect(widthPerLength(animal(560, 200))).toBe(1);
    expect(widthPerLength(animal(252, 360))).toBe(1); // Pterophyllum altum
    expect(widthPerLength(animal(180, 360))).toBe(0.5);
    expect(widthPerLength(animal(450, 600, { group: 'BIRD' }))).toBe(0.75);
    expect(widthPerLength(animal(0, 0, { cutout: null }))).toBe(1);
  });

  it('gives the usual size first and the record after it', () => {
    const t = ((key: string, values: Record<string, string>) => [key, ...Object.values(values)].join(' ')) as unknown as Parameters<typeof describeSize>[1];
    expect(describeSize({ lived: null, maxLengthCm: 450, typicalLength: { cm: 200, basis: 'COMMON' } }, t, format)).toBe('about 2 m 4.5 m');
    expect(describeSize({ lived: null, maxLengthCm: 640, typicalLength: { cm: 390, basis: 'MATURITY' } }, t, format)).toBe('adult 3.9 m 6.4 m');
    expect(describeSize({ lived: null, maxLengthCm: 250, typicalLength: { cm: 250, basis: 'MAXIMUM' } }, t, format)).toBe('upTo 2.5 m');
    expect(describeSize({ lived: null, maxLengthCm: null, typicalLength: null }, t, format)).toBeNull();
    expect(describeSize({ lived: { fromMa: 23, toMa: 3.6 }, maxLengthCm: 2430, typicalLength: { cm: 1050, basis: 'COMMON' } }, t, format)).toBe('estimated 10.5 m 24.3 m');
  });

  it('does not measure a curled or partly measured animal by its picture', () => {
    expect(fitsPicture(animal(400, 300))).toBe(true);
    expect(fitsPicture(animal(900, 100, { bodyShape: 'EEL_LIKE' }))).toBe(true);
    expect(fitsPicture(animal(400, 300, { bodyShape: 'EEL_LIKE' }))).toBe(false);
    expect(fitsPicture(animal(400, 300, { family: { name: 'Boidae' } }))).toBe(false); // Titanoboa
    expect(fitsPicture(animal(400, 300, { lengthType: 'CW' }))).toBe(false); // a spider crab, measured without its legs
  });

  it('places depths between the surface and the deepest trench', () => {
    expect(depthPosition(0)).toBe(0);
    expect(depthPosition(200)).toBeGreaterThan(0.35);
    expect(depthPosition(11000)).toBe(1);
  });
});

describe('photoLoader', () => {
  it('asks each host for a size it serves', () => {
    const inat = 'https://inaturalist-open-data.s3.amazonaws.com/photos/1/large.jpg';
    expect(photoLoader({ src: inat, width: 256 })).toContain('/medium.jpg');
    expect(photoLoader({ src: inat, width: 1080 })).toContain('/large.jpg');
    const commons = 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Fish.jpg/1280px-Fish.jpg';
    expect(photoLoader({ src: commons, width: 640 })).toMatch(/\/960px-Fish\.jpg$/);
    const original = 'https://upload.wikimedia.org/wikipedia/commons/a/ab/Fish.jpg';
    expect(photoLoader({ src: original, width: 640 })).toBe(original);
    expect(photoLoader({ src: '/fish/betta-splendens.webp', width: 384 })).toBe('/fish/small/betta-splendens.webp');
    expect(photoLoader({ src: '/fish/betta-splendens.webp', width: 640 })).toBe('/fish/betta-splendens.webp');
  });
});
