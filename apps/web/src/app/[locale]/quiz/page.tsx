import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Quiz } from '@/components/quiz';
import { PageHeader } from '@/components/section';
import type { AppLocale } from '@/i18n/routing';
import { pageMetadata } from '@/lib/metadata';

type Props = { params: Promise<{ locale: AppLocale }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'quiz' });
  return pageMetadata({ locale, path: '/quiz', title: t('title'), description: t('description') });
}

export default async function QuizPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('quiz');
  return (
    <>
      <PageHeader title={t('title')} lead={t('lead')} />
      <div className="wrap max-w-6xl pb-24">
        <Quiz />
      </div>
    </>
  );
}
