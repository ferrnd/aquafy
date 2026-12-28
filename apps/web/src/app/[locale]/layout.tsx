import type { Metadata, Viewport } from 'next';
import { Mona_Sans } from 'next/font/google';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { routing } from '@/i18n/routing';
import { SITE_URL } from '@/lib/metadata';
import { THEME_SCRIPT } from '@/lib/theme-script';
import '../globals.css';

// `subsets` only picks what is preloaded. Browsers fetch latin-ext when a name needs it.
const upright = Mona_Sans({ subsets: ['latin'], axes: ['wdth'], variable: '--font-ui' });
const slanted = Mona_Sans({ subsets: ['latin'], style: 'italic', variable: '--font-slanted', preload: false });

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f8faff' },
    { media: '(prefers-color-scheme: dark)', color: '#060d1f' },
  ],
};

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
    <html lang={locale} className={`${upright.variable} ${slanted.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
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
            fish: { gallery: fish.gallery, share: fish.share, copied: fish.copied, nav: fish.nav, body: fish.body },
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
