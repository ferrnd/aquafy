'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useRouter } from '@/i18n/navigation';
import { clientApi, type FishCard } from '@/lib/client-api';
import { commonName } from '@/lib/names';
import { FishArt } from './fish-art';
import { SearchIcon } from './icons';

type State = { status: 'idle' | 'loading' | 'failed' } | { status: 'done'; query: string; fish: FishCard[] };

/**
 * Combobox with species suggestions. Without onPick it is the site search:
 * a suggestion opens its page and Enter opens the full results.
 */
export function SearchBox({
  id,
  compact = false,
  label,
  onPick,
  onNavigate,
}: {
  id: string;
  compact?: boolean;
  label?: string;
  onPick?: (fish: FishCard) => void;
  onNavigate?: () => void;
}) {
  const t = useTranslations('search');
  const locale = useLocale();
  const router = useRouter();
  const listId = useId();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [answer, setAnswer] = useState<State>({ status: 'idle' });
  const field = useRef<HTMLInputElement>(null);
  const query = text.trim();
  const state: State = query.length < 2 ? { status: 'idle' } : answer;

  // Someone can type before the page finishes loading, and React does not see it.
  useEffect(() => {
    if (!field.current?.value) return;
    setText(field.current.value);
    setOpen(true);
  }, []);

  useEffect(() => {
    if (query.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setAnswer({ status: 'loading' });
      clientApi<FishCard[]>(`/fish/search?limit=7&locale=${locale}&q=${encodeURIComponent(query)}`, controller.signal)
        .then((fish) => {
          setActive(-1);
          setAnswer({ status: 'done', query, fish });
        })
        .catch(() => controller.signal.aborted || setAnswer({ status: 'failed' }));
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, locale]);

  const fish = state.status === 'done' ? state.fish : [];
  const showAll = !onPick && fish.length > 0;
  const optionCount = fish.length + (showAll ? 1 : 0);

  const leave = () => {
    setOpen(false);
    setText('');
    onNavigate?.();
  };
  const pick = (index: number) => {
    const chosen = fish[index];
    if (chosen && onPick) onPick(chosen);
    else router.push(chosen ? `/fish/${chosen.slug}` : `/fish?q=${encodeURIComponent(query)}`);
    leave();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false);
    }
    if (!optionCount || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
    event.preventDefault();
    setOpen(true);
    setActive((index) => (event.key === 'ArrowDown' ? (index + 1) % optionCount : (index <= 0 ? optionCount : index) - 1));
  };

  return (
    <form
      role="search"
      action={`/${locale}/fish`}
      className="relative text-ink"
      onSubmit={(event) => {
        event.preventDefault();
        if (active >= 0) pick(active);
        else if (onPick && fish[0]) pick(0);
        else if (!onPick && query) pick(-1);
      }}
      onBlur={(event) => event.currentTarget.contains(event.relatedTarget) || setOpen(false)}
    >
      <label htmlFor={id} className={label ? 'mb-1 block font-medium' : 'sr-only'}>
        {label ?? t('label')}
      </label>
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-4 z-1 -translate-y-1/2 text-muted" />
        <input
          ref={field}
          id={id}
          name="q"
          type="search"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          maxLength={100}
          placeholder={t('placeholder')}
          value={text}
          aria-expanded={open && state.status !== 'idle'}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
          onChange={(event) => {
            setText(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className={`field pl-11 ${compact ? 'min-h-11 rounded-full border-transparent bg-foam' : 'min-h-16 rounded-full pl-13 text-lg shadow-[0_18px_50px_-24px_rgb(4_8_60/0.6)]'}`}
        />
      </div>
      <p role="status" className="sr-only">
        {open && state.status === 'done' && t('results', { count: fish.length })}
      </p>
      {open && state.status !== 'idle' && (
        <div className="absolute inset-x-0 top-full z-30 mt-2 min-w-80 overflow-hidden rounded-3xl border border-line bg-surface p-1.5 shadow-2xl">
          {state.status === 'loading' && <p className="p-4 text-muted">{t('loading')}</p>}
          {state.status === 'failed' && <p className="p-4">{t('failed')}</p>}
          {state.status === 'done' && fish.length === 0 && <p className="p-4">{t('empty', { query: state.query })}</p>}
          <ul id={listId} role="listbox" aria-label={t('label')}>
            {fish.map((item, index) => (
              <li
                key={item.id}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === active}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => pick(index)}
                className="flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 hover:bg-foam aria-selected:bg-foam"
              >
                <span className="grid h-9 w-16 shrink-0 place-items-center">
                  <FishArt fish={item} sizes="64px" decorative className="max-h-9" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate leading-tight font-medium">{commonName(item, locale) ?? item.scientificName}</span>
                  <span className="binomial block truncate text-[0.95rem] leading-tight text-muted">{item.scientificName}</span>
                </span>
              </li>
            ))}
            {showAll && (
              <li
                id={`${listId}-${fish.length}`}
                role="option"
                aria-selected={active === fish.length}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => pick(-1)}
                className="mt-1 cursor-pointer rounded-2xl px-3 py-3 font-semibold text-accent hover:bg-foam aria-selected:bg-foam"
              >
                {t('all', { query })}
              </li>
            )}
          </ul>
        </div>
      )}
    </form>
  );
}
