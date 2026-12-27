/** Lowercase, accent-free form used for searching. */
export function normalise(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function slugify(value: string) {
  return normalise(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Drops markup, inline "(Ref. 123)" citations and repeated spaces from FishBase notes. */
export function cleanNote(value: unknown): string | null {
  const text = String(value ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/\s*[([]\s*(?:see\s+)?Refs?\.?\s*[\d\s,;.&andRef]*[)\]]/gi, '')
    .replace(/\s*\((?:https?:\/\/|www\.)[^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/\.{2}(?!\.)/g, '.')
    .trim();
  return text.length >= 20 ? text : null;
}

/** Shortens prose at a sentence boundary. */
export function truncateSentences(value: string, limit: number) {
  if (value.length <= limit) return value;
  const cut = value.slice(0, limit);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('.\n'));
  return end > limit / 3 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

/** Wikipedia plain-text extracts keep footnote marks and empty parentheses. */
export function cleanExtract(value: string) {
  return value
    .replace(/\[\d+\]/g, '')
    .replace(/\(\s*[;,]?\s*\)/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/ ([.,;])/g, '$1')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

export function capitalise(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/** Tank length and group size that FishBase notes state in a fixed wording. */
export function aquariumNote(comments: unknown) {
  const text = String(comments ?? '');
  const tank = /min(?:imum|\.)? aquarium size (\d+)\s*(?:-\s*\d+\s*)?cm/i.exec(text);
  const group = /groups? of (\d+) or more/i.exec(text);
  return { minTankLengthCm: tank ? Number(tank[1]) : null, minGroup: group ? Number(group[1]) : null };
}
