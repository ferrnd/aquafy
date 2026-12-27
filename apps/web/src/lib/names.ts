import type { AppLocale } from '@/i18n/routing';

interface Named {
  scientificName: string;
  names: { en: string | null; pt: string | null };
}

export const language = (locale: string): 'pt' | 'en' => (locale === 'pt-BR' ? 'pt' : 'en');

/** Common name in the interface language, if there is one. */
export const commonName = (fish: Named, locale: AppLocale | string) => fish.names[language(locale)];

/** What to call a species in a sentence: never empty. */
export const displayName = (fish: Named, locale: AppLocale | string) =>
  commonName(fish, locale) ?? fish.scientificName;
