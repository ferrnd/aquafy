import type { Metadata, Viewport } from 'next';
import { Hanken_Grotesk, Newsreader } from 'next/font/google';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { routing } from '@/i18n/routing';
import { SITE_URL } from '@/lib/metadata';
import '../globals.css';

const display = Newsreader({
  subsets: ['latin', 'latin-ext'],
  style: ['normal', 'italic'],
  axes: ['opsz'],
  variable: '--font-display',
});
const ui = Hanken_Grotesk({ subsets: ['latin', 'latin-ext'], variable: '--font-ui' });

export const viewport: Viewport = { themeColor: '#072a40' };

// Pages are rendered on the first visit and then cached, so the build does not need the API.
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: LayoutProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'meta' });
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t('title'), template: '%s | Aquafy' },
    description: t('description'),
  };
}

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations('nav');
  const { nav, search, card, catalogue, quiz, favorites, compare, aquarium, families, glossary, statistics, fish, enums, errors } =
    await getMessages();

  return (
    <html lang={locale} className={`${display.variable} ${ui.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a href="#content" className="button fixed top-2 left-2 z-50 not-focus:sr-only">
          {t('skip')}
        </a>
        <NextIntlClientProvider
          messages={{
            nav,
            search,
            card,
            catalogue,
            quiz,
            favorites,
            compare,
            aquarium,
            families,
            glossary,
            statistics,
            errors,
            fish: { gallery: fish.gallery, share: fish.share, copied: fish.copied, nav: fish.nav },
            enums: { iucn: enums.iucn, water: enums.water, bodyShape: enums.bodyShape },
          }}
        >
          <SiteHeader />
          <main id="content" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </main>
          <SiteFooter />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
