import { getTranslations, setRequestLocale } from 'next-intl/server';
import { GlossaryList } from '@/components/glossary-list';
import { PageHeader } from '@/components/section';
import type { AppLocale } from '@/i18n/routing';
import { data, type GlossaryTerm } from '@/lib/api';
import { pageMetadata } from '@/lib/metadata';

type Props = { params: Promise<{ locale: AppLocale }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'glossary' });
  return pageMetadata({ locale, path: '/glossary', title: t('title'), description: t('description') });
}

export default async function GlossaryPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, terms] = await Promise.all([getTranslations('glossary'), data<GlossaryTerm[]>('/glossary', { locale })]);
  return (
    <>
      <PageHeader title={t('title')} lead={t('lead')} />
      <div className="wrap pb-24">
        <GlossaryList terms={terms} />
      </div>
    </>
  );
}
