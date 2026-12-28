'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { clientApi, type FishCard } from '@/lib/client-api';
import { setFavorites, useStoredFavorites } from '@/lib/favorites';
import { FishGrid } from './fish-card';

const PER_REQUEST = 50;

export function FavoritesList() {
  const t = useTranslations('favorites');
  const errors = useTranslations('errors');
  const locale = useLocale();
  const ids = useStoredFavorites();
  const [known, setKnown] = useState(new Map<number, FishCard>());
  // Ids already asked for. One that never comes back belongs to a species that left the catalogue.
  const [asked, setAsked] = useState(new Set<number>());
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const missing = (ids ?? []).filter((id) => !asked.has(id)).join(',');

  useEffect(() => {
    if (!missing) return;
    const controller = new AbortController();
    const wanted = missing.split(',');
    const chunks = Array.from({ length: Math.ceil(wanted.length / PER_REQUEST) }, (_, index) => wanted.slice(index * PER_REQUEST, (index + 1) * PER_REQUEST));
    Promise.all(chunks.map((chunk) => clientApi<FishCard[]>(`/fish?ids=${chunk.join(',')}&perPage=${PER_REQUEST}&locale=${locale}`, controller.signal)))
      .then((pages) => {
        setFailed(false);
        setKnown((current) => new Map([...current, ...pages.flat().map((fish) => [fish.id, fish] as const)]));
        setAsked((current) => new Set([...current, ...wanted.map(Number)]));
      })
      .catch(() => controller.signal.aborted || setFailed(true));
    return () => controller.abort();
  }, [missing, locale, attempt]);

  if (failed) {
    return (
      <div role="alert">
        <p className="text-lg">{t('failed')}</p>
        <button type="button" onClick={() => setAttempt(attempt + 1)} className="button mt-4">
          {errors('retry')}
        </button>
      </div>
    );
  }
  if (!ids || missing) return <div aria-busy="true" className="min-h-80" />;
  if (!ids.length) {
    return (
      <div className="max-w-md">
        <h2 className="text-2xl">{t('empty')}</h2>
        <p className="mt-2 text-muted">{t('emptyText')}</p>
        <Link href="/species" className="button mt-6">
          {t('browse')}
        </Link>
      </div>
    );
  }
  return (
    <>
      <FishGrid fish={ids.flatMap((id) => known.get(id) ?? [])} heading="h2" />
      <button type="button" onClick={() => setFavorites([])} className="button-quiet mt-12">
        {t('clear')}
      </button>
    </>
  );
}
