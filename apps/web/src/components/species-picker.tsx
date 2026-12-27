'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { usePathname, useRouter } from '@/i18n/navigation';
import type { FishCard } from '@/lib/client-api';
import { displayName } from '@/lib/names';
import { FishArt } from './fish-art';
import { CloseIcon } from './icons';
import { SearchBox } from './search-box';

/** Keeps the chosen species in the `ids` parameter, so every selection has its own link. */
export function SpeciesPicker({ fish, max, label }: { fish: FishCard[]; max: number; label: string }) {
  const t = useTranslations('compare');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const show = (ids: number[]) => {
    const query = new URLSearchParams(params);
    if (ids.length) query.set('ids', ids.join(','));
    else query.delete('ids');
    startTransition(() => router.replace(`${pathname}${query.size ? `?${query}` : ''}`, { scroll: false }));
  };
  const ids = fish.map((item) => item.id);

  return (
    <div aria-busy={pending}>
      {fish.length > 0 && (
        <ul className="mb-5 flex flex-wrap gap-3">
          {fish.map((item) => (
            <li key={item.id} className="flex items-center gap-3 rounded-[3px] bg-plate py-2 pr-1 pl-3">
              <span className="grid h-10 w-16 place-items-center">
                <FishArt fish={item} sizes="64px" decorative className="max-h-10" />
              </span>
              <span className="leading-tight font-medium">{displayName(item, locale)}</span>
              <button
                type="button"
                aria-label={t('remove', { name: displayName(item, locale) })}
                onClick={() => show(ids.filter((id) => id !== item.id))}
                className="grid size-11 place-items-center text-muted hover:text-coral"
              >
                <CloseIcon />
              </button>
            </li>
          ))}
        </ul>
      )}
      {fish.length < max ? (
        <div className="max-w-md">
          <SearchBox id="species-picker" label={label} onPick={(item) => ids.includes(item.id) || show([...ids, item.id])} />
        </div>
      ) : (
        <p className="text-muted">{t('full')}</p>
      )}
    </div>
  );
}
