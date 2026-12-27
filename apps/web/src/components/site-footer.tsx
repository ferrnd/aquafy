import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { REPOSITORY } from '@/lib/metadata';
import { Logo } from './site-header';

const COLUMNS = [
  ['explore', [['catalogue', '/fish'], ['habitats', '/habitats'], ['families', '/families'], ['compare', '/compare'], ['random', '/random']]],
  ['learn', [['aquarium', '/aquarium'], ['conservation', '/conservation'], ['glossary', '/glossary'], ['quiz', '/quiz'], ['statistics', '/statistics']]],
] as const;

export function SiteFooter() {
  const t = useTranslations('footer');
  const nav = useTranslations('nav');
  const link = 'inline-block py-1.5 text-white/80 hover:text-white hover:underline';
  return (
    <footer className="on-dark bg-abyss text-white">
      <div className="wrap grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 text-white/80">{t('tagline')}</p>
        </div>
        {COLUMNS.map(([title, items]) => (
          <nav key={title} aria-label={t(title)}>
            <h2 className="text-lg">{t(title)}</h2>
            <ul className="mt-2">
              {items.map(([key, href]) => (
                <li key={key}>
                  <Link href={href} prefetch={href === '/random' ? false : undefined} className={link}>
                    {nav(key)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <nav aria-label={t('project')}>
          <h2 className="text-lg">{t('project')}</h2>
          <ul className="mt-2">
            <li>
              <Link href="/about" className={link}>
                {nav('about')}
              </Link>
            </li>
            <li>
              <a href={`${process.env.NEXT_PUBLIC_API_URL}/api/docs`} className={link}>
                {nav('api')}
              </a>
            </li>
            <li>
              <a href={REPOSITORY} className={link}>
                {t('source')}
              </a>
            </li>
            <li>
              <a href={`${REPOSITORY}/issues/new/choose`} className={link}>
                {t('correction')}
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <p className="wrap border-t border-white/15 py-6 text-sm text-white/70">{t('license')}</p>
    </footer>
  );
}
