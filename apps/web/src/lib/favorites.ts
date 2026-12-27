'use client';

import { useSyncExternalStore } from 'react';

const KEY = 'aquafy.favorites';
const NONE: number[] = [];
const listeners = new Set<() => void>();
let raw: string | null = null;
let ids: number[] = NONE;

export function parseFavorites(text: string | null): number[] {
  try {
    const value: unknown = JSON.parse(text ?? '[]');
    return Array.isArray(value) ? value.filter((id): id is number => Number.isInteger(id) && id > 0) : NONE;
  } catch {
    return NONE;
  }
}

function read() {
  let text: string | null = null;
  try {
    text = localStorage.getItem(KEY);
  } catch {
    // Storage can be blocked. Favorites then last only until the page closes.
    return ids;
  }
  if (text !== raw) {
    raw = text;
    ids = parseFavorites(text);
  }
  return ids;
}

export function setFavorites(next: number[]) {
  ids = next;
  raw = JSON.stringify(next);
  try {
    localStorage.setItem(KEY, raw);
  } catch {}
  listeners.forEach((listener) => listener());
}

export function toggleFavorite(id: number) {
  const current = read();
  setFavorites(current.includes(id) ? current.filter((item) => item !== id) : [id, ...current]);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

/** Null on the server and until the browser reads its storage. */
export const useStoredFavorites = () => useSyncExternalStore<number[] | null>(subscribe, read, () => null);

export const useFavorites = () => useStoredFavorites() ?? NONE;
