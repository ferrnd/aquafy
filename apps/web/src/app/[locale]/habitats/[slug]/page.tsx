import Image from 'next/image';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { FishGrid } from '@/components/fish-card';
import { Link } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import { api, apiOrNull, type FishCard, type Habitat, type Page } from '@/lib/api';
import { pageMetadata, SITE_URL } from '@/lib/metadata';
import { habitatPhoto } from '@/lib/site-photos';

type Props = { params: Promise<{ locale: AppLocale; slug: string }> };

const read = (slug: string, locale: AppLocale) => apiOrNull<Habitat>(`/habitats/${encodeURIComponent(slug)}`, { locale });

/** Rendered on the first visit, then cached. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  const habitat = await read(slug, locale);
  if (!habitat) return {};
  return pageMetadata({ locale, path: `/habitats/${habitat.slug}`, title: habitat.name, description: habitat.description, image: `${SITE_URL}/habitats/${habitat.slug}.jpg` });
}

export default async function HabitatPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const habitat = await read(slug, locale);
  if (!habitat) notFound();
  const [t, home, fish] = await Promise.all([
    getTranslations('habitats'),
    getTranslations('home'),
    api<Page<FishCard>>(`/fish?habitat=${habitat.slug}&perPage=12`, { locale }),
  ]);
  const photo = habitatPhoto(habitat.slug);
  return (
    <>
      <section className="on-dark relative isolate flex min-h-[26rem] items-end bg-deep text-white md:min-h-[34rem]">
        {photo && <Image src={`/habitats/${habitat.slug}.jpg`} alt="" fill priority sizes="100vw" className="-z-20 object-cover" />}
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(3_18_28/0.92),rgb(3_18_28/0.5)_50%,rgb(3_18_28/0.1))]" />
        <div className="wrap pt-32 pb-8">
          <h1 className="text-4xl md:text-6xl">{habitat.name}</h1>
          <p className="mt-4 max-w-2xl text-lg text-white/95">{habitat.description}</p>
          {photo && (
            <p className="mt-6 text-sm text-white/80">
              <a href={photo.sourceUrl} className="hover:underline">
                {home('photoBy', { author: photo.author, license: photo.license })}
              </a>
            </p>
          )}
        </div>
      </section>
      <section className="wrap py-14 md:py-20">
        <h2 className="mb-8 text-3xl md:text-4xl">{t('known')}</h2>
        <FishGrid fish={fish.data} />
        <Link href={`/fish?habitat=${habitat.slug}`} className="button mt-12">
          {t('all', { count: habitat.speciesCount })}
        </Link>
      </section>
    </>
  );
}
