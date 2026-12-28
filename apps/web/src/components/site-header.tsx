import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { HeartIcon, ShuffleIcon } from './icons';
import { LanguageSwitch } from './language-switch';
import { MobileMenu } from './mobile-menu';
import { SearchBox } from './search-box';
import { ThemeToggle } from './theme-toggle';

export const NAVIGATION = [
  ['catalogue', '/species'],
  ['legends', '/legends'],
  ['habitats', '/habitats'],
  ['families', '/families'],
  ['aquarium', '/aquarium'],
  ['compare', '/compare'],
  ['conservation', '/conservation'],
  ['quiz', '/quiz'],
] as const;

/** A blue tang, the fish that gives the site its colors. */
export function Logo({ wordClassName }: { wordClassName?: string }) {
  return (
    <span className="title flex items-center gap-2 text-[1.35rem] leading-none font-extrabold" aria-hidden="true">
      <svg viewBox="0 0 42 28" className="h-6 w-auto">
        <path d="M31 14 40.500 4.500c-1.600 6-1.600 13 0 19L31 14Z" className="fill-signal" stroke="var(--color-carbon)" strokeWidth="1" strokeLinejoin="round" />
        <path d="M2 14C6 5.500 13.500 1.500 21 2.800 27 3.900 31 8.500 33.500 14 31 19.500 27 24.100 21 25.200 13.500 26.500 6 22.500 2 14Z" className="fill-cobalt" />
        <path d="M13 6.500c7-1.500 13 1 16.500 6.200-4-2.400-7.600-2.600-9.800-.6-2.300 2.200-1.200 5.400 2.600 6.200-6.200 1.600-10.800-1-10.300-5.500.2-2.400.4-4.300 1-6.300Z" className="fill-carbon" />
        <circle cx="8.600" cy="12.200" r="1.700" fill="white" />
      </svg>
      <span className={wordClassName}>Aquafy</span>
    </span>
  );
}

export function SiteHeader() {
  const t = useTranslations('nav');
  return (
    <header className="sticky top-0 z-40 px-[clamp(0.5rem,2.5vw,2rem)] pt-3">
      <div className="float mx-auto flex h-16 max-w-[86rem] items-center gap-1 rounded-full pr-2 pl-5 shadow-[0_12px_40px_-18px_rgb(4_8_40/0.45)]">
        <Link href="/" aria-label={t('home')} className="mr-1 shrink-0 rounded-full py-2 lg:mr-3">
          <Logo wordClassName="max-[22rem]:hidden" />
        </Link>
        <nav aria-label={t('main')} className="hidden xl:block">
          <ul className="flex text-[0.95rem] font-medium">
            {NAVIGATION.map(([key, href]) => (
              <li key={key}>
                <Link href={href} className="block rounded-full px-2.5 py-2 transition-colors hover:bg-foam 2xl:px-3.5">
                  {t(key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mr-1 ml-auto hidden w-full max-w-60 md:block 2xl:max-w-80">
          <SearchBox id="header-search" compact />
        </div>
        <div className="flex items-center max-md:ml-auto">
          <Link href="/random" prefetch={false} aria-label={t('random')} title={t('random')} className="icon-button max-xs:hidden">
            <ShuffleIcon />
          </Link>
          <Link href="/favorites" aria-label={t('favorites')} title={t('favorites')} className="icon-button max-xs:hidden">
            <HeartIcon />
          </Link>
          <ThemeToggle />
          <LanguageSwitch />
          <MobileMenu
            items={[...NAVIGATION, ['favorites', '/favorites'], ['random', '/random'], ['glossary', '/glossary'], ['statistics', '/statistics'], ['about', '/about']]}
          />
        </div>
      </div>
    </header>
  );
}
