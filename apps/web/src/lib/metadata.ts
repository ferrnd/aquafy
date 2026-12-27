import type { Metadata } from 'next';
import { routing, type AppLocale } from '@/i18n/routing';

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
export const REPOSITORY = 'https://github.com/ferrnd/aquafy';

export const languageLinks = (path: string) => ({
  ...Object.fromEntries(routing.locales.map((locale) => [locale, `${SITE_URL}/${locale}${path}`])),
  'x-default': `${SITE_URL}/${routing.defaultLocale}${path}`,
});

/** Title, canonical address, language alternates and social card of a page. */
export function pageMetadata(page: {
  locale: AppLocale;
  path: string;
  title: string;
  description: string;
  image?: string;
  noIndex?: boolean;
}): Metadata {
  const url = `${SITE_URL}/${page.locale}${page.path}`;
  const image = page.image ?? `${SITE_URL}/hero/sharks-and-jacks.jpg`;
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: url, languages: languageLinks(page.path) },
    openGraph: {
      title: page.title,
      description: page.description,
      url,
      siteName: 'Aquafy',
      type: 'website',
      locale: page.locale === 'pt-BR' ? 'pt_BR' : 'en_US',
      images: [{ url: image }],
    },
    twitter: { card: 'summary_large_image' },
    ...(page.noIndex && { robots: { index: false, follow: true } }),
  };
}
