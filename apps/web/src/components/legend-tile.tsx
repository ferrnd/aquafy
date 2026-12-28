import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import type { Legend } from '@/lib/client-api';
import { language } from '@/lib/names';
import { Photo } from './photo';

/** Historical artwork with the name over it. Folklore never uses the plates of the real species. */
export function LegendGrid({ legends, heading: Heading = 'h3', shelf = false }: { legends: Legend[]; heading?: 'h2' | 'h3'; shelf?: boolean }) {
  const t = useTranslations('legends');
  const lang = language(useLocale());
  return (
    <ul className={`grid gap-4 xs:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${shelf ? 'shelf' : ''}`}>
      {legends.map((legend) => (
        <li key={legend.slug} className="rise">
          <article className="on-dark panel group relative isolate flex h-full min-h-80 flex-col justify-end overflow-hidden bg-night p-5 text-ink sm:min-h-104 sm:p-6">
            {legend.image && (
              <Photo
                src={legend.image.url}
                alt=""
                fill
                sizes="(min-width: 1280px) 340px, (min-width: 1024px) 33vw, (min-width: 416px) 50vw, 100vw"
                className="-z-20 object-cover transition-transform duration-700 ease-glide group-hover:scale-105"
              />
            )}
            <div className="scrim" />
            <p className="text-sm font-semibold">{t('badge')}</p>
            <Heading className="mt-1 text-2xl wrap-anywhere md:text-3xl">
              <Link href={`/legends/${legend.slug}`} className="after:absolute after:inset-0">
                {legend.names[lang]}
              </Link>
            </Heading>
            <p className="mt-1">{legend.place}</p>
          </article>
        </li>
      ))}
    </ul>
  );
}
