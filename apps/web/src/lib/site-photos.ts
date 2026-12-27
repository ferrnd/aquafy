import photos from '@/content/photos.json';

export interface SitePhoto {
  width: number;
  height: number;
  author: string;
  license: string;
  licenseUrl: string | null;
  sourceUrl: string;
}

export const SITE_PHOTOS: Record<string, SitePhoto> = photos;

export const habitatPhoto = (slug: string) => SITE_PHOTOS[`habitats/${slug}`];
