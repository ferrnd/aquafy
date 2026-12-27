import { fetchInBatches, get } from '../http.js';
import type { WikidataFish } from './wikidata.js';

export interface InatPhoto {
  id: number;
  license: string;
  author: string;
  url: string;
  width: number;
  height: number;
  place?: string;
  takenAt?: string;
  latitude?: number;
  longitude?: number;
  lifeStage?: 'ADULT' | 'JUVENILE';
  observationId?: number;
}

export interface InatTaxon {
  id: number;
  name: string;
  namePt: string | null;
  nameEn: string | null;
  observations: number;
  photos: InatPhoto[];
}

interface ApiPhoto {
  id: number;
  license_code: string | null;
  attribution: string;
  attribution_name?: string;
  url: string;
  original_dimensions?: { width: number; height: number };
}

const API = 'https://api.inaturalist.org/v1';
/** Licenses that allow reuse. No-derivatives ones are left out: photos are resized. */
const REUSABLE = new Set(['cc0', 'cc-by', 'cc-by-sa', 'cc-by-nc', 'cc-by-nc-sa']);

function toPhoto(photo: ApiPhoto): InatPhoto[] {
  if (!photo.license_code || !REUSABLE.has(photo.license_code) || !photo.original_dimensions) return [];
  return [
    {
      id: photo.id,
      license: photo.license_code,
      author:
        photo.attribution_name ??
        photo.attribution.replace(/^\(c\) /, '').replace(/, (some|no) rights reserved.*$/, ''),
      url: photo.url.replace('/square.', '/large.'),
      width: photo.original_dimensions.width,
      height: photo.original_dimensions.height,
    },
  ];
}

/** Curated taxon photos and common names, 30 species per request. */
export async function fetchInatTaxa(fish: WikidataFish[]) {
  return fetchInBatches<WikidataFish, InatTaxon>({
    name: 'inaturalist-taxa',
    items: fish.filter((item) => item.inaturalistId),
    size: 30,
    // iNaturalist asks clients to stay at or below 60 requests per minute.
    intervalMs: 1100,
    async fetchBatch(batch) {
      const ids = batch.map((item) => item.inaturalistId).join(',');
      const response = await get(`${API}/taxa/${ids}?locale=pt-BR`);
      const { results } = (await response.json()) as {
        results: {
          id: number;
          name: string;
          preferred_common_name?: string;
          english_common_name?: string;
          observations_count: number;
          taxon_photos?: { photo: ApiPhoto }[];
        }[];
      };
      return results.map((taxon) => ({
        id: taxon.id,
        name: taxon.name,
        namePt: taxon.preferred_common_name ?? null,
        nameEn: taxon.english_common_name ?? null,
        observations: taxon.observations_count,
        photos: (taxon.taxon_photos ?? []).flatMap(({ photo }) => toPhoto(photo)),
      }));
    },
  });
}

const LIFE_STAGE_TERM = 1;
const LIFE_STAGES: Record<number, InatPhoto['lifeStage']> = { 2: 'ADULT', 8: 'JUVENILE' };

/** One request per species, so only the best known ones are asked for. */
const OBSERVATION_LIMIT = 1500;

/** Photos of wild fish with place and date. */
export async function fetchInatObservations(fish: WikidataFish[]) {
  return fetchInBatches<WikidataFish, { taxonId: number; photos: InatPhoto[] }>({
    name: 'inaturalist-observations',
    items: fish.slice(0, OBSERVATION_LIMIT).filter((item) => item.inaturalistId),
    size: 1,
    intervalMs: 1100,
    async fetchBatch([item]) {
      const params = new URLSearchParams({
        taxon_id: String(item!.inaturalistId),
        photo_license: 'cc0,cc-by,cc-by-sa,cc-by-nc,cc-by-nc-sa',
        quality_grade: 'research',
        captive: 'false',
        order_by: 'votes',
        per_page: '12',
      });
      const response = await get(`${API}/observations?${params}`);
      const { results } = (await response.json()) as {
        results: {
          id: number;
          place_guess: string | null;
          location: string | null;
          observed_on: string | null;
          obscured: boolean;
          photos: ApiPhoto[];
          annotations?: { controlled_attribute_id: number; controlled_value_id: number }[];
        }[];
      };
      const photos = results.flatMap((observation) => {
        const [photo] = observation.photos.flatMap(toPhoto);
        if (!photo) return [];
        const [latitude, longitude] = observation.location?.split(',').map(Number) ?? [];
        const stage = observation.annotations?.find((a) => a.controlled_attribute_id === LIFE_STAGE_TERM);
        return [
          {
            ...photo,
            observationId: observation.id,
            place: observation.place_guess ?? undefined,
            takenAt: observation.observed_on ?? undefined,
            // Obscured observations (threatened species) carry a displaced position.
            latitude: observation.obscured ? undefined : latitude,
            longitude: observation.obscured ? undefined : longitude,
            lifeStage: stage && LIFE_STAGES[stage.controlled_value_id],
          },
        ];
      });
      return [{ taxonId: item!.inaturalistId!, photos }];
    },
  });
}
