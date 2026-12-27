import { getTranslations, setRequestLocale } from 'next-intl/server';
import { FamilyList } from '@/components/family-list';
import { PageHeader } from '@/components/section';
import type { AppLocale } from '@/i18n/routing';
import { allFamilies } from '@/lib/families';
import { pageMetadata } from '@/lib/metadata';

type Props = { params: Promise<{ locale: AppLocale }> };

/** Rendered on the first visit, then cached, so the build does not need the API. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'families' });
  return pageMetadata({ locale, path: '/families', title: t('title'), description: t('description') });
}

export default async function FamiliesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, families] = await Promise.all([getTranslations('families'), allFamilies(locale)]);
  return (
    <>
      <PageHeader title={t('title')} lead={t('lead')} />
      <div className="wrap pb-24">
        <FamilyList families={families.map(({ name, names, order, speciesCount }) => ({ name, names, order, speciesCount }))} />
      </div>
    </>
  );
}
