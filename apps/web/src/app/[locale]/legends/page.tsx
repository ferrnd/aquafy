import { getTranslations, setRequestLocale } from 'next-intl/server';
import { LegendGrid } from '@/components/legend-tile';
import { PageHeader } from '@/components/section';
import type { AppLocale } from '@/i18n/routing';
import { data, type Legend } from '@/lib/api';
import { pageMetadata } from '@/lib/metadata';

type Props = { params: Promise<{ locale: AppLocale }> };

/** Rendered on the first visit, then cached, so the build does not need the API. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'legends' });
  return pageMetadata({ locale, path: '/legends', title: t('title'), description: t('description') });
}

export default async function LegendsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, legends] = await Promise.all([getTranslations('legends'), data<Legend[]>('/legends', { locale })]);
  return (
    <>
      <PageHeader title={t('title')} lead={t('lead')} />
      <div className="wrap pb-24">
        <LegendGrid legends={legends} heading="h2" />
      </div>
    </>
  );
}
