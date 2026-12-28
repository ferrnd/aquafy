'use client';

import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { Link } from '@/i18n/navigation';
import { CloseIcon, MenuIcon } from './icons';
import { SearchBox } from './search-box';

type NavKey = 'catalogue' | 'legends' | 'habitats' | 'families' | 'aquarium' | 'compare' | 'conservation' | 'quiz' | 'favorites' | 'random' | 'glossary' | 'statistics' | 'about';

export function MobileMenu({ items }: { items: (readonly [NavKey, string])[] }) {
  const t = useTranslations('nav');
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  return (
    <>
      <button type="button" aria-label={t('menu')} onClick={() => dialog.current?.showModal()} className="icon-button xl:hidden">
        <MenuIcon />
      </button>
      <dialog
        ref={dialog}
        aria-label={t('menu')}
        onClick={(event) => event.target === dialog.current && close()}
        className="m-0 ml-auto h-dvh max-h-none w-full max-w-md overflow-y-auto bg-ground text-ink"
      >
        <div className="flex min-h-full flex-col gap-6 p-5">
          <button type="button" aria-label={t('close')} onClick={close} className="icon-button self-end">
            <CloseIcon />
          </button>
          <SearchBox id="menu-search" onNavigate={close} />
          <nav aria-label={t('main')}>
            <ul>
              {items.map(([key, href]) => (
                <li key={key}>
                  <Link href={href} onClick={close} prefetch={href === '/random' ? false : undefined} className="title block rounded-2xl px-2 py-2.5 text-[1.7rem] hover:bg-foam">
                    {t(key)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </dialog>
    </>
  );
}
