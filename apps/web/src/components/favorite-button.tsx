'use client';

import { useTranslations } from 'next-intl';
import { toggleFavorite, useFavorites } from '@/lib/favorites';
import { HeartIcon } from './icons';

export function FavoriteButton({ id, name, className = '' }: { id: number; name: string; className?: string }) {
  const t = useTranslations('card');
  const saved = useFavorites().includes(id);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={t(saved ? 'unfavorite' : 'favorite', { name })}
      onClick={() => toggleFavorite(id)}
      className={`grid size-11 place-items-center rounded-full text-muted hover:text-coral aria-pressed:text-coral aria-pressed:[&_path]:fill-current ${className}`}
    >
      <HeartIcon />
    </button>
  );
}
