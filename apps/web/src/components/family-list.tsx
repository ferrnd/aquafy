'use client';

import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { useDeferredValue, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { language } from '@/lib/names';
import { plain } from '@/lib/plain';

export interface FamilyRow {
  name: string;
  names: { en: string | null; pt: string | null };
  order: string;
  speciesCount: number;
}

export function FamilyList({ families }: { families: FamilyRow[] }) {
  const t = useTranslations('families');
  const lang = language(useLocale());
  const format = useFormatter();
  const [text, setText] = useState('');
  const query = plain(useDeferredValue(text));
  const found = families.filter((family) => plain(`${family.name} ${family.names[lang] ?? ''} ${family.order}`).includes(query));
  return (
    <>
      <label className="block max-w-sm font-medium">
        {t('search')}
        <input type="search" value={text} onChange={(event) => setText(event.target.value)} className="field mt-1" />
      </label>
      {found.length === 0 ? (
        <p role="status" className="mt-10 text-lg">
          {t('empty')}
        </p>
      ) : (
        <table className="mt-8 w-full text-left">
          <thead>
            <tr className="text-muted">
              <th scope="col" className="pb-2 font-normal">{t('family')}</th>
              <th scope="col" className="pb-2 font-normal max-sm:hidden">{t('order')}</th>
              <th scope="col" className="pb-2 text-right font-normal">{t('species')}</th>
            </tr>
          </thead>
          <tbody>
            {found.map((family) => (
              <tr key={family.name} className="relative border-t border-line transition-colors hover:bg-plate">
                <td className="py-2.5 pr-4 wrap-anywhere">
                  <Link href={`/families/${family.name.toLowerCase()}`} prefetch={false} className="title text-xl after:absolute after:inset-0">
                    {family.name}
                  </Link>
                  {family.names[lang] && <span className="text-muted max-sm:block sm:ml-3">{family.names[lang]}</span>}
                </td>
                <td className="py-2.5 pr-4 wrap-anywhere text-muted max-sm:hidden">{family.order}</td>
                <td className="py-2.5 text-right tabular-nums">{format.number(family.speciesCount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
