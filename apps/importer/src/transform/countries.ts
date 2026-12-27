import type { Row } from '../sources/fishbase.js';
import { continent } from './vocabulary.js';

/**
 * FishBase splits some countries and territories into parts with codes of its
 * own. These are the ones whose ISO parent is not the first three digits.
 */
const SPECIAL_CODES: Record<string, number> = {
  '156A': 158, // Taiwan
  '250A': 258, // Tahiti
  '250C': 258, // Tuamotu
  '250D': 258, // Marquesas
  '582A': 583, // Caroline Islands
  '810B': 643, // Kuril Islands
  '826E': 654, // Ascension
  '826F': 86, // Chagos
  '826G': 654, // Tristan da Cunha
  '826I': 480, // Cargados Carajos
  '826H': 10, // British Antarctic Territory
  '10AL': 10,
  F111: 232, // Eritrea
  I076: 76, // Saint Peter and Saint Paul Rocks
  I16: 356, // Andaman Islands
  I17: 480, // Rodrigues
  I188: 188, // Cocos Island
  I484: 484, // Revillagigedo
  I555: 10, // Antarctica
  I556: 392, // Ogasawara
  I557: 36, // Lord Howe
  I558: 76, // Trindade and Martin Vaz
  I887: 887, // Socotra
  '736': 729, // Sudan
  '891': 688, // Serbia
};

export function isoCode(code: unknown): number | null {
  const value = String(code ?? '').trim();
  if (value in SPECIAL_CODES) return SPECIAL_CODES[value]!;
  // Withdrawn code of the Channel Islands. FishBase gives it the ISO code of the United Kingdom.
  if (value === '830') return null;
  return /^\d{3}[A-Z]?$/.test(value) ? Number(value.slice(0, 3)) : null;
}

const english = new Intl.DisplayNames('en', { type: 'region' });
const portuguese = new Intl.DisplayNames('pt-BR', { type: 'region' });

export function buildCountries(rows: Row[]) {
  const countries = new Map<number, Row>();
  for (const row of rows) {
    const id = isoCode(row.C_Code);
    const iso2 = String(row.ISO2Alpha ?? '');
    const where = continent(row.Continent);
    if (!id || !/^[A-Z]{2}$/.test(iso2) || !where || countries.has(id)) continue;
    countries.set(id, {
      id,
      iso2,
      nameEn: english.of(iso2),
      namePt: portuguese.of(iso2),
      continent: where,
    });
  }
  return countries;
}
