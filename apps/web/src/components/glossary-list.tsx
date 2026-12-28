'use client';

import { useTranslations } from 'next-intl';
import { useDeferredValue, useState } from 'react';
import { plain } from '@/lib/plain';

const TOPICS = ['anatomy', 'behaviour', 'biology', 'ecology', 'conservation', 'aquarium'] as const;

export function GlossaryList({ terms }: { terms: { slug: string; topic: string; name: string; definition: string }[] }) {
  const t = useTranslations('glossary');
  const [text, setText] = useState('');
  const [topic, setTopic] = useState('');
  const query = plain(useDeferredValue(text));
  const found = terms.filter((term) => (!topic || term.topic === topic) && plain(`${term.name} ${term.definition}`).includes(query));
  return (
    <>
      <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
        <label className="block w-full max-w-sm font-medium">
          {t('search')}
          <input type="search" value={text} onChange={(event) => setText(event.target.value)} className="field mt-1" />
        </label>
        <div role="group" aria-label={t('all')} className="flex flex-wrap gap-2">
          {['', ...TOPICS].map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={topic === value}
              onClick={() => setTopic(value)}
              className="chip"
            >
              {value ? t(`topics.${value as (typeof TOPICS)[number]}`) : t('all')}
            </button>
          ))}
        </div>
      </div>
      {found.length === 0 && (
        <p role="status" className="mt-10 text-lg">
          {t('empty')}
        </p>
      )}
      <dl className="mt-10 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {found.map((term) => (
          <div key={term.slug} id={term.slug} className="panel scroll-mt-28 bg-plate p-6">
            <dt className="title text-2xl wrap-anywhere hyphens-auto">{term.name}</dt>
            <dd className="mt-2 text-muted">{term.definition}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
