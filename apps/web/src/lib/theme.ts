'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { THEME_KEY } from './theme-script';

type Theme = 'light' | 'dark';

const root = () => document.documentElement;
const systemDark = () => matchMedia('(prefers-color-scheme: dark)');

function stored(): Theme | null {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

const preferred = (): Theme => stored() ?? (systemDark().matches ? 'dark' : 'light');

function subscribe(notify: () => void) {
  const observer = new MutationObserver(notify);
  observer.observe(root(), { attributeFilter: ['data-theme'] });
  const system = systemDark();
  const follow = () => (root().dataset.theme = preferred());
  system.addEventListener('change', follow);
  return () => {
    observer.disconnect();
    system.removeEventListener('change', follow);
  };
}

export function useTheme() {
  const dark = useSyncExternalStore(subscribe, () => root().dataset.theme === 'dark', () => false);
  // Changing the language replaces <html>, and the attribute goes with it.
  useEffect(() => {
    root().dataset.theme ??= preferred();
  }, []);
  const toggle = () => {
    const next: Theme = dark ? 'light' : 'dark';
    const apply = () => {
      root().dataset.theme = next;
    };
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Storage can be blocked. The choice then lasts until the page closes.
    }
    if ('startViewTransition' in document && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(apply);
    else apply();
  };
  return { dark, toggle };
}
