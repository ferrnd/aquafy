import { getTranslations, setRequestLocale } from 'next-intl/server';
import { HabitatTile } from '@/components/habitat-tile';
import { PageHeader } from '@/components/section';
import type { AppLocale } from '@/i18n/routing';
import { data, type Habitat } from '@/lib/api';
import { pageMetadata } from '@/lib/metadata';

type Props = { params: Promise<{ locale: AppLocale }> };

/** Rendered on the first visit, then cached, so the build does not need the API. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'habitats' });
  return pageMetadata({ locale, path: '/habitats', title: t('title'), description: t('description') });
}

export default async function HabitatsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, habitats] = await Promise.all([getTranslations('habitats'), data<Habitat[]>('/habitats', { locale })]);
  return (
    <>
      <PageHeader title={t('title')} lead={t('lead')} />
      <ul className="wrap grid gap-4 pb-24 sm:grid-cols-2 lg:grid-cols-3">
        {habitats.map((habitat) => (
          <li key={habitat.slug} className="rise">
            <HabitatTile habitat={habitat} heading="h2" />
          </li>
        ))}
      </ul>
    </>
  );
}
