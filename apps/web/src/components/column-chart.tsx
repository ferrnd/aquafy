'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';

export interface Column {
  key: string;
  label: string;
  count: number;
}

const HEIGHT = 260;

/** Columns over time. Pointing at or focusing a column reads its value. */
export function ColumnChart({ caption, columns, labelEvery }: { caption: string; columns: Column[]; labelEvery: number }) {
  const t = useTranslations('statistics');
  const format = useFormatter();
  const largest = Math.max(...columns.map((column) => column.count), 1);
  const [active, setActive] = useState(columns.findIndex((column) => column.count === largest));
  const current = columns[active]!;
  return (
    <figure>
      <p aria-live="polite" className="mb-3 text-lg">
        <strong className="font-semibold">{current.label}</strong>: {t('columnValue', { count: current.count })}
      </p>
      <div role="group" aria-label={caption} className="flex items-end gap-0.5 border-b border-[#8fa3ad]" style={{ height: HEIGHT }} onMouseLeave={() => setActive(columns.findIndex((column) => column.count === largest))}>
        {columns.map((column, index) => (
          <button
            key={column.key}
            type="button"
            aria-label={`${column.label}: ${format.number(column.count)}`}
            onMouseEnter={() => setActive(index)}
            onFocus={() => setActive(index)}
            onClick={() => setActive(index)}
            className="flex h-full min-w-0 flex-1 items-end"
          >
            <span className="w-full rounded-t-[4px]" style={{ height: `${Math.max(1, (column.count / largest) * 100)}%`, backgroundColor: index === active ? '#072a40' : '#0c6f8a' }} />
          </button>
        ))}
      </div>
      <div aria-hidden="true" className="mt-1.5 flex gap-0.5 text-sm text-muted">
        {columns.map((column, index) => (
          <span key={column.key} className="relative h-5 min-w-0 flex-1">
            {index % labelEvery === 0 && <span className="absolute left-0 whitespace-nowrap">{column.key}</span>}
          </span>
        ))}
      </div>
      <details className="mt-4">
        <summary className="font-medium text-teal">{t('table')}</summary>
        <table className="mt-3 text-left">
          <thead>
            <tr className="text-muted">
              <th scope="col" className="pr-10 font-normal">{t('group')}</th>
              <th scope="col" className="text-right font-normal">{t('count')}</th>
            </tr>
          </thead>
          <tbody>
            {columns.map((column) => (
              <tr key={column.key} className="border-t border-line">
                <td className="py-1 pr-10">{column.label}</td>
                <td className="py-1 text-right tabular-nums">{format.number(column.count)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
