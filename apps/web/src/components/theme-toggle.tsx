'use client';

import { useTranslations } from 'next-intl';
import { useTheme } from '@/lib/theme';
import { MoonIcon, SunIcon } from './icons';

export function ThemeToggle() {
  const t = useTranslations('nav');
  const { dark, toggle } = useTheme();
  return (
    <button type="button" aria-pressed={dark} aria-label={t('dark')} title={t('dark')} onClick={toggle} className="icon-button">
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}
