'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useState, type PointerEvent } from 'react';

export interface Column {
  key: string;
  label: string;
  count: number;
}

/** Columns over time. Pointing at a column or moving the slider reads its value. */
export function ColumnChart({ caption, columns, labelEvery }: { caption: string; columns: Column[]; labelEvery: number }) {
  const t = useTranslations('statistics');
  const format = useFormatter();
  const largest = Math.max(...columns.map((column) => column.count), 1);
  const [active, setActive] = useState(columns.findIndex((column) => column.count === largest));
  const current = columns[active]!;
  const pointAt = (event: PointerEvent<HTMLDivElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    setActive(Math.min(columns.length - 1, Math.max(0, Math.floor(((event.clientX - left) / width) * columns.length))));
  };
  return (
    <figure>
      <p className="mb-3 text-lg">
        <strong className="font-semibold">{current.label}</strong>: {t('columnValue', { count: current.count })}
      </p>
      <div aria-hidden="true" onPointerMove={pointAt} onPointerDown={pointAt}>
        <div className="flex h-[260px] items-end gap-0.5 border-b border-[#8fa3ad]">
          {columns.map((column, index) => (
            <span
              key={column.key}
              className="min-w-0 flex-1 rounded-t-[4px]"
              style={{ height: `${Math.max(1, (column.count / largest) * 100)}%`, backgroundColor: index === active ? '#072a40' : '#0c6f8a' }}
            />
          ))}
        </div>
        <div className="mt-1.5 flex gap-0.5 text-sm text-muted">
          {columns.map((column, index) => (
            <span key={column.key} className="relative h-5 min-w-0 flex-1">
              {index % labelEvery === 0 && <span className="absolute left-0 whitespace-nowrap">{column.key}</span>}
            </span>
          ))}
        </div>
      </div>
      <input
        type="range"
        min={0}
        max={columns.length - 1}
        value={active}
        onChange={(event) => setActive(Number(event.target.value))}
        aria-label={caption}
        aria-valuetext={`${current.label}: ${t('columnValue', { count: current.count })}`}
        className="mt-3 h-6 w-full accent-teal"
      />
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
