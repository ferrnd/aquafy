'use client';

import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { Link } from '@/i18n/navigation';
import { CloseIcon, MenuIcon } from './icons';
import { SearchBox } from './search-box';

type NavKey = 'catalogue' | 'habitats' | 'families' | 'aquarium' | 'compare' | 'conservation' | 'quiz' | 'glossary' | 'statistics' | 'about';

export function MobileMenu({ items }: { items: (readonly [NavKey, string])[] }) {
  const t = useTranslations('nav');
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  return (
    <>
      <button type="button" aria-label={t('menu')} onClick={() => dialog.current?.showModal()} className="grid size-11 place-items-center xl:hidden">
        <MenuIcon />
      </button>
      <dialog
        ref={dialog}
        aria-label={t('menu')}
        onClick={(event) => event.target === dialog.current && close()}
        className="on-dark m-0 ml-auto h-dvh max-h-none w-full max-w-sm overflow-y-auto bg-deep text-white"
      >
        <div className="flex min-h-full flex-col gap-6 p-5">
          <button type="button" aria-label={t('close')} onClick={close} className="grid size-11 place-items-center self-end">
            <CloseIcon />
          </button>
          <SearchBox id="menu-search" onNavigate={close} />
          <nav aria-label={t('main')}>
            <ul>
              {items.map(([key, href]) => (
                <li key={key} className="border-b border-white/15">
                  <Link href={href} onClick={close} className="block py-3 font-serif text-2xl">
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
