'use client';

import { useTranslations } from 'next-intl';

export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = useTranslations('errors');
  return (
    <div role="alert" className="wrap py-24 md:py-36">
      <h1 className="text-4xl md:text-6xl">{t('failed')}</h1>
      <p className="mt-4 text-lg text-muted">{t('failedText')}</p>
      <button type="button" onClick={reset} className="button mt-8">
        {t('retry')}
      </button>
    </div>
  );
}
