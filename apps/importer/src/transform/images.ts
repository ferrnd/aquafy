import type { CommonsImage } from '../sources/commons.js';
import type { InatPhoto, InatTaxon } from '../sources/inaturalist.js';

const MAX_PHOTOS = 10;
const MIN_WIDTH = 640;

const CC_NAMES: Record<string, [name: string, url: string]> = {
  cc0: ['CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/'],
  'cc-by': ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'],
  'cc-by-sa': ['CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
  'cc-by-nc': ['CC BY-NC 4.0', 'https://creativecommons.org/licenses/by-nc/4.0/'],
  'cc-by-nc-sa': ['CC BY-NC-SA 4.0', 'https://creativecommons.org/licenses/by-nc-sa/4.0/'],
};

const FREE_COMMONS_LICENSE = /^(cc0|cc by(-sa)? [\d.]+|public domain)/i;
/** Drawings, plates, maps, museum pieces and food are not photographs of the living fish. */
const NOT_A_PHOTO =
  /illustrat|drawing|zeichnung|bleeker|engraving|painting|artwork|lithograph|plate|museum|skeleton|skull|fossil|map|distribution|specimen|taxiderm|cuisine|cooking|kokbok|market|dish|stamp|otolith|x-ray|radiograph|naturalis|holotype|encyclop|natural history/i;

export function isCommonsPhoto(image: CommonsImage) {
  return (
    FREE_COMMONS_LICENSE.test(image.license) &&
    /\.jpe?g$/i.test(image.file) &&
    image.author !== '' &&
    !NOT_A_PHOTO.test(`${image.file} ${image.categories} ${image.description}`)
  );
}

interface Photo {
  url: string;
  width: number;
  height: number;
  author: string;
  sourceName: string;
  sourceUrl: string;
  license: string;
  licenseUrl: string | null;
  place: string | null;
  latitude: number | null;
  longitude: number | null;
  takenAt: string | null;
  lifeStage: InatPhoto['lifeStage'] | null;
}

function fromInat(photo: InatPhoto): Photo {
  const [license, licenseUrl] = CC_NAMES[photo.license]!;
  // The "large" rendition is at most 1024 px on its longest side.
  const scale = Math.min(1, 1024 / Math.max(photo.width, photo.height));
  return {
    url: photo.url,
    width: Math.round(photo.width * scale),
    height: Math.round(photo.height * scale),
    author: photo.author,
    sourceName: 'iNaturalist',
    sourceUrl: photo.observationId
      ? `https://www.inaturalist.org/observations/${photo.observationId}`
      : `https://www.inaturalist.org/photos/${photo.id}`,
    license,
    licenseUrl,
    place: photo.place ?? null,
    latitude: photo.latitude ?? null,
    longitude: photo.longitude ?? null,
    takenAt: photo.takenAt ?? null,
    lifeStage: photo.lifeStage ?? null,
  };
}

function fromCommons(image: CommonsImage): Photo {
  const scale = Math.min(1, 1280 / image.width);
  return {
    // The API appends tracking parameters to file addresses.
    url: image.url.split('?')[0]!,
    width: Math.round(image.width * scale),
    height: Math.round(image.height * scale),
    author: image.author.slice(0, 200),
    sourceName: 'Wikimedia Commons',
    sourceUrl: image.pageUrl,
    license: image.license,
    licenseUrl: image.licenseUrl,
    place: null,
    latitude: null,
    longitude: null,
    takenAt: null,
    lifeStage: null,
  };
}

/** Community-picked photos first, then located observations, then Commons. */
export function photosOf(input: {
  taxon?: InatTaxon;
  observations?: InatPhoto[];
  commons?: CommonsImage;
}) {
  const located = new Map((input.observations ?? []).map((photo) => [photo.id, photo]));
  // A few taxa list the same photo twice, so both groups are keyed by photo id.
  const picked = new Map((input.taxon?.photos ?? []).map((photo) => [photo.id, { ...photo, ...located.get(photo.id) }]));
  const curated = [...picked.values()];
  const others = [...located.values()].filter((photo) => !picked.has(photo.id));
  const landscapeFirst = (photos: InatPhoto[]) => [
    ...photos.filter((photo) => photo.width >= photo.height),
    ...photos.filter((photo) => photo.width < photo.height),
  ];
  const fromWikimedia =
    input.commons && input.commons.width >= MIN_WIDTH && isCommonsPhoto(input.commons) ? [fromCommons(input.commons)] : [];
  const photos = [...landscapeFirst(curated).slice(0, 7), ...landscapeFirst(others)]
    .filter((photo) => photo.width >= MIN_WIDTH)
    .slice(0, MAX_PHOTOS - fromWikimedia.length)
    .map(fromInat);
  return [...photos, ...fromWikimedia];
}
