import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { FishGrid } from '@/components/fish-card';
import { Photo } from '@/components/photo';
import { Link } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import { apiOrNull, type LegendDetail } from '@/lib/api';
import { pageMetadata } from '@/lib/metadata';
import { language } from '@/lib/names';

type Props = { params: Promise<{ locale: AppLocale; slug: string }> };

const read = (slug: string, locale: AppLocale) => apiOrNull<LegendDetail>(`/legends/${encodeURIComponent(slug)}`, { locale });

/** Rendered on the first visit, then cached. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  const legend = await read(slug, locale);
  if (!legend) return {};
  return pageMetadata({ locale, path: `/legends/${slug}`, title: legend.names[language(locale)]!, description: legend.lead, image: legend.image?.url });
}

export default async function LegendPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const legend = await read(slug, locale);
  if (!legend) notFound();
  const t = await getTranslations('legends');
  const { image } = legend;
  return (
    <article>
      <header className="px-[clamp(0.5rem,2.5vw,2rem)] pt-3">
        <div className={`on-dark panel mx-auto grid max-w-[86rem] overflow-hidden bg-night text-ink ${image ? 'lg:grid-cols-2' : ''}`}>
          <div className="flex flex-col justify-end p-6 sm:p-9 lg:min-h-[38rem] lg:p-12">
            <p className="mb-auto pb-10 font-semibold">{t('notReal')}</p>
            <h1 className="giant text-[clamp(2.5rem,5.4vw,5rem)] wrap-anywhere hyphens-auto">{legend.names[language(locale)]}</h1>
            <p className="mt-3 text-lg text-muted">{legend.place}</p>
            <p className="mt-5 text-xl leading-snug text-pretty">{legend.lead}</p>
          </div>
          {image && (
            <figure className="flex flex-col max-lg:order-first">
              <div className="grid min-h-72 flex-1 place-items-center p-3 sm:min-h-96 lg:p-6">
                <Photo
                  src={image.url}
                  alt={t('artAlt', { title: image.title, author: image.author })}
                  width={image.width}
                  height={image.height}
                  priority
                  sizes="(min-width: 1024px) 620px, 95vw"
                  className="h-auto max-h-[34rem] w-auto max-w-full rounded-3xl object-contain"
                />
              </div>
              <figcaption className="px-6 pb-5 text-center text-[0.9rem]">
                {image.title}. {image.author}.{' '}
                {image.licenseUrl ? (
                  <a href={image.licenseUrl} rel="license noreferrer" className="underline">
                    {image.license}
                  </a>
                ) : (
                  image.license
                )}
                .{' '}
                <a href={image.sourceUrl} rel="noreferrer" className="underline">
                  {t('viewArt')}
                </a>
              </figcaption>
            </figure>
          )}
        </div>
      </header>
      <div className="wrap max-w-5xl pt-16 pb-24">
        <section aria-labelledby="story">
          <h2 id="story" className="text-[clamp(2rem,4vw,3.25rem)]">
            {t('story')}
          </h2>
          <p className="mt-6 max-w-[68ch] text-lg whitespace-pre-line">{legend.story}</p>
        </section>
        <section aria-labelledby="origin" className="panel mt-14 bg-plate p-6 md:p-9">
          <h2 id="origin" className="text-3xl">
            {t('origin')}
          </h2>
          <p className="mt-4 max-w-[68ch] text-lg whitespace-pre-line">{legend.origin}</p>
        </section>
        {legend.animals.length > 0 && (
          <section aria-labelledby="animals" className="pt-16">
            <h2 id="animals" className="mb-8 text-3xl">
              {t('animals')}
            </h2>
            <FishGrid fish={legend.animals} columns="xs:grid-cols-2 md:grid-cols-3" />
          </section>
        )}
        <section aria-labelledby="sources" className="pt-16">
          <h2 id="sources" className="text-2xl">
            {t('sources')}
          </h2>
          <ul className="mt-3 space-y-1">
            {legend.sources.map((source) => (
              <li key={source}>
                <a href={source} rel="noreferrer" className="text-link inline-block py-0.5 wrap-anywhere">
                  {decodeURI(source.replace('https://', ''))}
                </a>
              </li>
            ))}
          </ul>
          <Link href="/legends" className="button mt-10">
            {t('all')}
          </Link>
        </section>
      </div>
    </article>
  );
}
