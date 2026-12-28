import { useFormatter, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { pageWindow } from '@/lib/filters';

export function Pagination({ page, total, path, query }: { page: number; total: number; path: string; query: URLSearchParams }) {
  const t = useTranslations('catalogue');
  const format = useFormatter();
  if (total < 2) return null;
  const href = (target: number) => {
    const next = new URLSearchParams(query);
    if (target === 1) next.delete('page');
    else next.set('page', String(target));
    return `${path}${next.size ? `?${next}` : ''}`;
  };
  return (
    <nav aria-label={t('pagination')} className="mt-14 flex flex-wrap items-center justify-center gap-2">
      {page > 1 && (
        <Link href={href(page - 1)} rel="prev" className="button-quiet">
          {t('previous')}
        </Link>
      )}
      <ul className="flex items-center gap-1 max-sm:hidden">
        {pageWindow(page, total).map((item, index) => (
          <li key={item ?? `gap-${index}`}>
            {item === null ? (
              <span className="px-2 text-muted">…</span>
            ) : (
              <Link
                href={href(item)}
                aria-current={item === page ? 'page' : undefined}
                className="grid min-h-11 min-w-11 place-items-center rounded-full px-2 transition-colors hover:bg-foam aria-[current]:bg-ink aria-[current]:font-semibold aria-[current]:text-ground"
              >
                {format.number(item)}
              </Link>
            )}
          </li>
        ))}
      </ul>
      <p className="px-3 text-muted sm:sr-only">{t('page', { page: format.number(page), total })}</p>
      {page < total && (
        <Link href={href(page + 1)} rel="next" className="button-quiet">
          {t('next')}
        </Link>
      )}
    </nav>
  );
}
