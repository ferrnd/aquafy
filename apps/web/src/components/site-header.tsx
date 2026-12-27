import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { HeartIcon, ShuffleIcon } from './icons';
import { LanguageSwitch } from './language-switch';
import { MobileMenu } from './mobile-menu';
import { SearchBox } from './search-box';

export const NAVIGATION = [
  ['catalogue', '/fish'],
  ['habitats', '/habitats'],
  ['families', '/families'],
  ['aquarium', '/aquarium'],
  ['compare', '/compare'],
  ['conservation', '/conservation'],
  ['quiz', '/quiz'],
] as const;

export function Logo() {
  return (
    <svg viewBox="0 0 132 32" className="h-7 w-auto" aria-hidden="true">
      <path
        d="M2 16.500C6 9 13 6.5 19.5 8.200c4 1 7 3.7 9.5 7.300l7-5.500c-1 3.8-1 8.7.3 12.700L29 17.800c-3.3 4.7-8 7.2-13 6.900C10.3 24.4 5.5 21.5 2 16.500Zm8.3-2.600a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z"
        fill="currentColor"
        fillRule="evenodd"
      />
      <text x="43" y="23.5" fontFamily="var(--font-display), Georgia, serif" fontSize="25" fontWeight="500" fill="currentColor">
        Aquafy
      </text>
    </svg>
  );
}

export function SiteHeader() {
  const t = useTranslations('nav');
  return (
    <header className="on-dark sticky top-0 z-40 bg-deep text-white">
      <div className="wrap flex h-16 items-center gap-3 lg:gap-6">
        <Link href="/" aria-label={t('home')} className="shrink-0">
          <Logo />
        </Link>
        <nav aria-label={t('main')} className="hidden xl:block">
          <ul className="flex gap-5 text-[0.95rem]">
            {NAVIGATION.map(([key, href]) => (
              <li key={key}>
                <Link href={href} className="block py-2 text-white/85 hover:text-white hover:underline hover:underline-offset-8">
                  {t(key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto hidden w-full max-w-72 md:block">
          <SearchBox id="header-search" compact />
        </div>
        <div className="flex items-center gap-1 max-md:ml-auto">
          <Link href="/random" prefetch={false} aria-label={t('random')} title={t('random')} className="grid size-11 place-items-center text-white/85 hover:text-white">
            <ShuffleIcon />
          </Link>
          <Link href="/favorites" aria-label={t('favorites')} title={t('favorites')} className="grid size-11 place-items-center text-white/85 hover:text-white">
            <HeartIcon />
          </Link>
          <LanguageSwitch />
          <MobileMenu items={[...NAVIGATION, ['glossary', '/glossary'], ['statistics', '/statistics'], ['about', '/about']]} />
        </div>
      </div>
    </header>
  );
}
