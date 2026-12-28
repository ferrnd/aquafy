'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useRouter } from '@/i18n/navigation';
import { clientApi, type FishCard, type Legend } from '@/lib/client-api';
import { commonName, language } from '@/lib/names';
import { FishArt } from './fish-art';
import { SearchIcon } from './icons';
import { Photo } from './photo';

type State = { status: 'idle' | 'loading' | 'failed' } | { status: 'done'; query: string; fish: FishCard[]; legends: Legend[] };

/**
 * Combobox with species suggestions. Without onPick it is the site search, which
 * also finds legends: a suggestion opens its page and Enter opens the full results.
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
  const isSiteSearch = !onPick;
  const state: State = query ? answer : { status: 'idle' };

  // Someone can type before the page finishes loading, and React does not see it.
  useEffect(() => {
    if (!field.current?.value) return;
    setText(field.current.value);
    setOpen(true);
  }, []);

  useEffect(() => {
    if (!query) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      // The last suggestions stay until the new ones arrive.
      setAnswer((last) => (last.status === 'done' ? last : { status: 'loading' }));
      const ask = <T,>(path: string) => clientApi<T[]>(`${path}locale=${locale}&q=${encodeURIComponent(query)}`, controller.signal);
      Promise.all([ask<FishCard>('/fish/search?limit=7&'), isSiteSearch ? ask<Legend>('/legends?') : []])
        .then(([fish, legends]) => {
          setActive(-1);
          setAnswer({ status: 'done', query, fish, legends: legends.slice(0, 3) });
        })
        .catch(() => controller.signal.aborted || setAnswer({ status: 'failed' }));
    }, 120);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, locale, isSiteSearch]);

  const { fish, legends } = state.status === 'done' ? state : { fish: [], legends: [] };
  const showAll = !onPick && fish.length > 0;
  const found = fish.length + legends.length;
  const optionCount = found + (showAll ? 1 : 0);

  const leave = () => {
    setOpen(false);
    setText('');
    onNavigate?.();
  };
  const pick = (index: number) => {
    const chosen = fish[index];
    const legend = legends[index - fish.length];
    if (chosen && onPick) onPick(chosen);
    else router.push(chosen ? `/species/${chosen.slug}` : legend ? `/legends/${legend.slug}` : `/species?q=${encodeURIComponent(query)}`);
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
      action={`/${locale}/species`}
      className="relative text-ink"
      onSubmit={(event) => {
        event.preventDefault();
        if (active >= 0) pick(active);
        // Not the first answer to what was typed a moment before.
        else if (onPick && fish[0] && state.status === 'done' && state.query === query) pick(0);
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
          placeholder={t(compact ? 'short' : 'placeholder')}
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
        {open && state.status === 'done' && t('results', { count: found })}
      </p>
      {open && state.status !== 'idle' && (
        <div className="absolute inset-x-0 top-full z-30 mt-2 min-w-80 overflow-hidden rounded-3xl border border-line bg-surface p-1.5 shadow-2xl">
          {state.status === 'loading' && <p className="p-4 text-muted">{t('loading')}</p>}
          {state.status === 'failed' && <p className="p-4">{t('failed')}</p>}
          {state.status === 'done' && found === 0 && <p className="p-4">{t('empty', { query: state.query })}</p>}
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
            {legends.map((legend, index) => (
              <li
                key={legend.slug}
                id={`${listId}-${fish.length + index}`}
                role="option"
                aria-selected={fish.length + index === active}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => pick(fish.length + index)}
                className="flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 hover:bg-foam aria-selected:bg-foam"
              >
                {legend.image ? <Photo src={legend.image.url} alt="" width={64} height={36} className="h-9 w-16 shrink-0 rounded-lg object-cover" /> : <span className="w-16 shrink-0" />}
                <span className="min-w-0">
                  <span className="block truncate leading-tight font-medium">{legend.names[language(locale)]}</span>
                  <span className="block truncate text-[0.95rem] leading-tight text-muted">{t('legend')}</span>
                </span>
              </li>
            ))}
            {showAll && (
              <li
                id={`${listId}-${found}`}
                role="option"
                aria-selected={active === found}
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
