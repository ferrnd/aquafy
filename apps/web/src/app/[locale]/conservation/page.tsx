import { getTranslations, setRequestLocale } from 'next-intl/server';
import { BarTable } from '@/components/bar-table';
import { FishGrid } from '@/components/fish-card';
import { IUCN_COLOURS, IucnBadge } from '@/components/iucn-badge';
import { PageHeader, SectionHeading } from '@/components/section';
import { Link } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import { api, data, type FishCard, type Page, type Statistics } from '@/lib/api';
import { pageMetadata } from '@/lib/metadata';
import { language } from '@/lib/names';

type Props = { params: Promise<{ locale: AppLocale }> };
type Category = keyof typeof IUCN_COLOURS;

const HELP = ['trade', 'release', 'food', 'record'] as const;

/** Rendered on the first visit, then cached, so the build does not need the API. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'conservation' });
  return pageMetadata({ locale, path: '/conservation', title: t('title'), description: t('description') });
}

export default async function ConservationPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, home, statistics, critical, rare, brazilian] = await Promise.all([
    getTranslations('conservation'),
    getTranslations('home'),
    data<Statistics>('/statistics'),
    api<Page<FishCard>>('/fish?iucn=CR&withCutout=true&perPage=8', { locale }),
    api<Page<FishCard>>('/fish?iucn=CR&endemic=true&perPage=4', { locale }),
    api<Page<FishCard>>('/fish?country=BR&native=true&threatened=true&perPage=8', { locale }),
  ]);
  const lang = language(locale);
  const more = (href: string) => (
    <Link href={href} className="text-link">
      {home('seeAll')}
    </Link>
  );
  return (
    <>
      <PageHeader title={t('title')} lead={t('lead')} />
      <section className="wrap pb-16 md:pb-24">
        <h2 className="text-2xl md:text-3xl">{t('distribution')}</h2>
        <div className="mt-6">
          <BarTable
            caption={t('distribution')}
            group={t('title')}
            value={t('distribution')}
            rows={statistics.iucn.map((row) => ({
              key: row.key,
              count: row.count,
              colour: IUCN_COLOURS[row.key as Category],
              label: (
                <Link href={`/fish?iucn=${row.key}`} className="block hover:text-teal">
                  <IucnBadge code={row.key as Category} />
                  <span className="block text-sm text-muted sm:pl-9">{t(`definitions.${row.key as Category}`)}</span>
                </Link>
              ),
            }))}
          />
        </div>
      </section>
      <section className="bg-foam py-16 md:py-24">
        <div className="wrap">
          <SectionHeading title={t('critical')} action={more('/fish?iucn=CR')} />
          <FishGrid fish={critical.data} />
        </div>
      </section>
      <section className="wrap py-16 md:py-24">
        <SectionHeading title={t('rare')} text={t('rareText', { count: rare.meta.total })} action={more('/fish?iucn=CR&endemic=true')} />
        <FishGrid fish={rare.data} />
      </section>
      <section className="bg-foam py-16 md:py-24">
        <div className="wrap">
          <SectionHeading title={t('brazil')} action={more('/fish?country=BR&native=true&threatened=true')} />
          <FishGrid fish={brazilian.data} />
        </div>
      </section>
      <section className="wrap grid gap-14 py-16 md:py-24 lg:grid-cols-2">
        <div>
          <h2 className="mb-6 text-2xl md:text-3xl">{t('countries')}</h2>
          <BarTable
            caption={t('countries')}
            group={t('title')}
            value={t('threatened')}
            rows={statistics.threatenedByCountry.map((row) => ({
              key: row.iso2,
              count: row.count,
              colour: '#b4490f',
              label: (
                <Link href={`/fish?country=${row.iso2}&native=true&threatened=true`} className="hover:text-teal hover:underline">
                  {row.names[lang]}
                </Link>
              ),
            }))}
          />
        </div>
        <div>
          <h2 className="mb-6 text-2xl md:text-3xl">{t('help')}</h2>
          <ul className="text-lg">
            {HELP.map((item) => (
              <li key={item} className="border-t border-line py-4">
                {t(`helpItems.${item}`)}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
