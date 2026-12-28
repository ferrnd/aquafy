import { useTranslations } from 'next-intl';
import { SearchBox } from '@/components/search-box';
import { Link } from '@/i18n/navigation';

export default function NotFound() {
  const t = useTranslations('errors');
  return (
    <div className="wrap py-24 md:py-36">
      <h1 className="giant max-w-5xl">{t('notFound')}</h1>
      <p className="mt-6 text-xl text-muted">{t('notFoundText')}</p>
      <div className="mt-8 max-w-md">
        <SearchBox id="not-found-search" label={t('search')} />
      </div>
      <Link href="/" className="button mt-8">
        {t('home')}
      </Link>
    </div>
  );
}
