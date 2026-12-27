import { getTranslations, setRequestLocale } from 'next-intl/server';
import { FavoritesList } from '@/components/favorites-list';
import { PageHeader } from '@/components/section';
import type { AppLocale } from '@/i18n/routing';
import { pageMetadata } from '@/lib/metadata';

type Props = { params: Promise<{ locale: AppLocale }> };

/** Rendered on the first visit, then cached, so the build does not need the API. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'favorites' });
  return pageMetadata({ locale, path: '/favorites', title: t('title'), description: t('description'), noIndex: true });
}

export default async function FavoritesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('favorites');
  return (
    <>
      <PageHeader title={t('title')} lead={t('lead')} />
      <div className="wrap pb-24">
        <FavoritesList />
      </div>
    </>
  );
}
