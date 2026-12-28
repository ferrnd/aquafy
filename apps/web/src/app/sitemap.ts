import type { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';
import { data, type Family, type Habitat, type Legend } from '@/lib/api';
import { allFamilies } from '@/lib/families';
import { languageLinks, SITE_URL } from '@/lib/metadata';

const PAGES = ['', '/species', '/legends', '/habitats', '/families', '/aquarium', '/compare', '/conservation', '/glossary', '/quiz', '/statistics', '/about'];
const DAY = 86_400;

// Rendered on request, because the build has no API to ask.
export const dynamic = 'force-dynamic';

const entries = (path: string, lastModified?: string): MetadataRoute.Sitemap =>
  routing.locales.map((locale) => ({ url: `${SITE_URL}/${locale}${path}`, lastModified, alternates: { languages: languageLinks(path) } }));

/** Page zero holds the fixed pages. Each of the others holds ten thousand species in both languages. */
export const generateSitemaps = () => [0, 1, 2, 3, 4].map((id) => ({ id }));

export default async function sitemap({ id }: { id: Promise<string> }): Promise<MetadataRoute.Sitemap> {
  const page = Number(await id);
  if (page === 0) {
    const [habitats, families, legends]: [Habitat[], Family[], Legend[]] = await Promise.all([data<Habitat[]>('/habitats'), allFamilies('en'), data<Legend[]>('/legends')]);
    return [
      ...PAGES.flatMap((path) => entries(path)),
      ...habitats.flatMap((habitat) => entries(`/habitats/${habitat.slug}`)),
      ...legends.flatMap((legend) => entries(`/legends/${legend.slug}`)),
      ...families.flatMap((family) => entries(`/families/${family.name.toLowerCase()}`)),
    ];
  }
  const species = await data<{ slug: string; updatedAt: string }[]>(`/fish/slugs?page=${page}`, { revalidate: DAY });
  return species.flatMap((fish) => entries(`/species/${fish.slug}`, fish.updatedAt));
}
