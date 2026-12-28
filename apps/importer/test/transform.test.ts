import { normalise, slugify } from '@aquafy/database';
import { describe, expect, it } from 'vitest';
import { parseCsv } from '../src/csv.js';
import { extinctSpecies, legends } from '../src/editorial.js';
import { shiftIds } from '../src/sources/fishbase.js';
import { habitatsOf } from '../src/transform/habitats.js';
import { isCommonsPhoto, photosOf } from '../src/transform/images.js';
import { assess, credibleLength } from '../src/transform/quality.js';
import { isoCode } from '../src/transform/countries.js';
import { aquariumNote, cleanExtract, cleanNote, truncateSentences } from '../src/transform/text.js';
import { dietCategory, iucnCategory, occurrenceStatus } from '../src/transform/vocabulary.js';

describe('lengths', () => {
  it('leaves out adult lengths that do not fit the record', () => {
    expect(credibleLength(200, 450)).toBe(200);
    expect(credibleLength(1.8, 427)).toBeNull(); // Alligator mississippiensis, in metres
    expect(credibleLength(11_280, 1800)).toBeNull(); // Balaenoptera borealis, in millimetres
    expect(credibleLength(30, null)).toBe(30);
    expect(credibleLength(null, 100)).toBeNull();
  });
});

describe('animals other than fishes', () => {
  it('moves SeaLifeBase identifiers away from those of FishBase', () => {
    expect(shiftIds({ SpecCode: 69, FamCode: 3, Length: 3300, Genus: 'Balaenoptera' })).toEqual({ SpecCode: 5_000_069, FamCode: 10_003, Length: 3300, Genus: 'Balaenoptera' });
    expect(shiftIds({ SpecCode: 69, PreySpecCode: 24, PreySpecCodeDB: 'FB' })).toMatchObject({ SpecCode: 5_000_069, PreySpecCode: 24 });
  });

  it('keeps every extinct animal and legend complete and sourced', () => {
    for (const species of extinctSpecies()) {
      expect(species.lived[0], species.scientificName).toBeGreaterThanOrEqual(species.lived[1]);
      expect(species.size.maxLengthCm, species.scientificName).toBeGreaterThanOrEqual(species.size.commonLengthCm ?? 0);
      expect(species.sources?.length, species.scientificName).toBeGreaterThan(0);
      for (const text of Object.values(species.texts ?? {})) expect([Boolean(text!.en), Boolean(text!.pt)], species.scientificName).toEqual([true, true]);
    }
    for (const legend of legends()) {
      expect(legend.sources.length, legend.slug).toBeGreaterThan(0);
      for (const text of [legend.name, legend.place, legend.lead, legend.story, legend.origin]) expect([Boolean(text.en), Boolean(text.pt)], legend.slug).toEqual([true, true]);
      if (legend.image) expect(legend.image.license, legend.slug).toMatch(/^(cc0|cc by|public domain|pd)/i);
    }
  });
});

describe('text', () => {
  it('removes accents for searching and slugs', () => {
    expect(normalise('  Acará-Bandeira  Real ')).toBe('acara-bandeira real');
    expect(slugify('Pterophyllum scalare')).toBe('pterophyllum-scalare');
  });

  it('drops markup and citations from FishBase notes', () => {
    expect(cleanNote('Found in <i>rivers</i> (Ref. 123, 456) and lakes [Ref. 7] .')).toBe('Found in rivers and lakes.');
    expect(cleanNote('Too short')).toBeNull();
    expect(cleanNote('Minimum depth from Ref. 58018. Lives over sandy bottoms.')).toBe('Lives over sandy bottoms.');
    expect(cleanNote(null)).toBeNull();
  });

  it('shortens prose at the end of a sentence', () => {
    expect(truncateSentences('One sentence here. Another one that is cut', 30)).toBe('One sentence here.');
    expect(truncateSentences('Short.', 30)).toBe('Short.');
  });

  it('cleans the leftovers of plain-text extracts', () => {
    expect(cleanExtract('The oscar ( ; ) is a cichlid.[12]\n\n\nIt is large .')).toBe('The oscar is a cichlid.\nIt is large.');
  });

  it('reads tank and group sizes stated in notes', () => {
    expect(aquariumNote('Kept in groups of 5 or more; minimum aquarium size 80 cm.')).toEqual({
      minTankLengthCm: 80,
      minGroup: 5,
    });
    expect(aquariumNote('')).toEqual({ minTankLengthCm: null, minGroup: null });
  });
});

describe('vocabulary', () => {
  it('leaves unknown values empty instead of guessing', () => {
    expect(occurrenceStatus('something new')).toBeNull();
    expect(iucnCategory('LR/nt')).toBe('NT');
    expect(iucnCategory(null)).toBe('NE');
  });

  it('classifies diets from the feeding type and the herbivory class', () => {
    expect(dietCategory('selective plankton feeding', null, 0)).toBe('PLANKTIVORE');
    expect(dietCategory('hunting macrofauna (predator)', null, 0)).toBe('CARNIVORE');
    expect(dietCategory(null, 'mainly plants/detritus (troph. 2-2.19)', 0.8)).toBe('DETRITIVORE');
    expect(dietCategory(null, 'mainly plants/detritus (troph. 2-2.19)', 0.1)).toBe('HERBIVORE');
    expect(dietCategory(null, null, 0)).toBeNull();
  });
});

describe('places', () => {
  it('maps FishBase codes to ISO countries', () => {
    expect(isoCode('076')).toBe(76);
    expect(isoCode('840B')).toBe(840);
    expect(isoCode('156A')).toBe(158);
    expect(isoCode('??')).toBeNull();
  });

  it('derives habitats from ecology flags, zone and water bodies', () => {
    expect(
      habitatsOf({
        ecology: [{ Stream: -1, Mangroves: 0 }],
        saltwater: false,
        zone: 'BENTHOPELAGIC',
        climate: 'TROPICAL',
        depthMaxM: null,
        waterBodyKinds: new Set(['LAKE']),
      }),
    ).toEqual(['rivers-and-streams', 'lakes']);
  });
});

describe('photos', () => {
  const photo = (id: number, width: number, height: number) => ({
    id,
    width,
    height,
    url: `https://example.org/${id}.jpg`,
    author: 'Someone',
    license: 'cc-by',
  });

  it('puts wide photos first and drops small ones', () => {
    const photos = photosOf({
      taxon: { photos: [photo(1, 800, 1200), photo(2, 1200, 800), photo(3, 300, 200)] } as never,
    });
    expect(photos.map((item) => item.url)).toEqual(['https://example.org/2.jpg', 'https://example.org/1.jpg']);
    expect(photos[0]).toMatchObject({ width: 1024, height: 683, license: 'CC BY 4.0', author: 'Someone' });
  });

  it('rejects drawings, museum pieces and unclear licenses from Commons', () => {
    const image = {
      file: 'Oscar in river.jpg',
      author: 'Someone',
      license: 'CC BY-SA 3.0',
      categories: '',
      description: '',
    };
    expect(isCommonsPhoto(image as never)).toBe(true);
    expect(isCommonsPhoto({ ...image, categories: 'Fish illustrations' } as never)).toBe(false);
    expect(isCommonsPhoto({ ...image, license: 'CC BY-ND 4.0' } as never)).toBe(false);
    expect(isCommonsPhoto({ ...image, license: 'GFDL' } as never)).toBe(false);
  });
});

it('scores completeness and lists what is missing', () => {
  expect(assess({ size: true, diet: false }, 4)).toEqual({
    completeness: 50,
    confidence: 'MEDIUM',
    missingFields: ['diet'],
  });
});

it('parses quoted CSV fields', () => {
  expect(parseCsv('a,b\r\n1,"x, ""y""\nz"\r\n')).toEqual([{ a: '1', b: 'x, "y"\nz' }]);
});
