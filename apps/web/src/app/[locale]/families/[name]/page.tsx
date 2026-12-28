import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { FishGrid } from '@/components/fish-card';
import { PageHeader } from '@/components/section';
import { Link } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import { api, apiOrNull, type Family, type FishCard, type Page } from '@/lib/api';
import { pageMetadata } from '@/lib/metadata';
import { language } from '@/lib/names';

type Props = { params: Promise<{ locale: AppLocale; name: string }> };

const read = (name: string) => apiOrNull<Family>(`/families/${encodeURIComponent(name)}`);

/** Rendered on the first visit, then cached. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props) {
  const { locale, name } = await params;
  const family = await read(name);
  if (!family) return {};
  const t = await getTranslations({ locale, namespace: 'families' });
  const common = family.names[language(locale)];
  return pageMetadata({
    locale,
    path: `/families/${family.name.toLowerCase()}`,
    title: common ? `${family.name} (${common})` : family.name,
    description: t('familyDescription', { name: common ? `${family.name} (${common})` : family.name, count: family.speciesCount }),
  });
}

export default async function FamilyPage({ params }: Props) {
  const { locale, name } = await params;
  setRequestLocale(locale);
  const family = await read(name);
  if (!family) notFound();
  const slug = family.name.toLowerCase();
  const [t, fish] = await Promise.all([getTranslations('families'), api<Page<FishCard>>(`/fish?family=${slug}&perPage=12`, { locale })]);
  return (
    <>
      <PageHeader title={family.name} lead={family.names[language(locale)]}>
        <p className="mt-3 text-muted">
          {t('order')}: {family.order}, {family.class}
        </p>
      </PageHeader>
      <section className="wrap pt-4 pb-24">
        <h2 className="mb-8 text-3xl md:text-4xl">{t('known')}</h2>
        <FishGrid fish={fish.data} />
        {fish.meta.total > fish.data.length && (
          <Link href={`/species?family=${slug}`} className="button mt-12">
            {t('all', { count: family.speciesCount })}
          </Link>
        )}
      </section>
    </>
  );
}
