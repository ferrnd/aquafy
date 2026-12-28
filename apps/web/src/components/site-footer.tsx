import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { REPOSITORY } from '@/lib/metadata';
import { Logo } from './site-header';

const COLUMNS = [
  ['explore', [['catalogue', '/species'], ['legends', '/legends'], ['habitats', '/habitats'], ['families', '/families'], ['compare', '/compare'], ['random', '/random']]],
  ['learn', [['aquarium', '/aquarium'], ['conservation', '/conservation'], ['glossary', '/glossary'], ['quiz', '/quiz'], ['statistics', '/statistics']]],
] as const;

export function SiteFooter() {
  const t = useTranslations('footer');
  const nav = useTranslations('nav');
  const link = 'inline-block py-1.5 text-muted transition-colors hover:text-ink';
  return (
    <footer className="on-dark overflow-hidden bg-night text-ink">
      <div className="wrap grid gap-10 pt-16 pb-12 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-5 text-muted">{t('tagline')}</p>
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
      <p className="wrap pb-8 text-sm text-muted">{t('license')}</p>
      {/* Decoration. The name is already in the logo above. */}
      <div aria-hidden="true" className="water-word pb-[0.04em] text-center text-[23vw] leading-none font-black tracking-[-0.045em] select-none" data-text="Aquafy" />
    </footer>
  );
}
