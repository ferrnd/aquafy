'use client';

import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Suspense } from 'react';
import { Link, usePathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

const LABELS = { 'pt-BR': ['PT', 'Português'], en: ['EN', 'English'] } as const;

function Links({ query }: { query: string }) {
  const active = useLocale();
  const pathname = usePathname();
  return routing.locales.map((locale) => (
    <Link
      key={locale}
      href={pathname + query}
      locale={locale}
      hrefLang={locale}
      lang={locale}
      aria-current={locale === active ? 'true' : undefined}
      className="grid h-11 min-w-9 place-items-center text-sm font-semibold text-white/70 hover:text-white aria-[current]:text-white aria-[current]:underline aria-[current]:decoration-lagoon aria-[current]:decoration-2 aria-[current]:underline-offset-8"
    >
      <span>
        {LABELS[locale][0]}
        <span className="sr-only">, {LABELS[locale][1]}</span>
      </span>
    </Link>
  ));
}

function LinksWithQuery() {
  const query = useSearchParams().toString();
  return <Links query={query && `?${query}`} />;
}

export function LanguageSwitch() {
  const t = useTranslations('nav');
  return (
    <div role="group" aria-label={t('language')} className="flex">
      <Suspense fallback={<Links query="" />}>
        <LinksWithQuery />
      </Suspense>
    </div>
  );
}
