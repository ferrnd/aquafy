import { useFormatter } from 'next-intl';
import type { ReactNode } from 'react';

export interface BarRow {
  key: string;
  label: ReactNode;
  count: number;
  colour?: string;
}

/** Horizontal bars that are also a real table: every value has its label and number. */
export function BarTable({ caption, group, value, rows }: { caption: string; group: string; value: string; rows: BarRow[] }) {
  const format = useFormatter();
  const largest = Math.max(...rows.map((row) => row.count), 1);
  return (
    <table className="w-full text-left">
      <caption className="sr-only">{caption}</caption>
      <thead className="sr-only">
        <tr>
          <th scope="col">{group}</th>
          <th scope="col">{value}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key}>
            <th scope="row" className="w-[42%] py-1.5 pr-4 align-middle leading-snug font-normal sm:w-52">
              {row.label}
            </th>
            <td className="py-1.5">
              <span className="flex items-center gap-3">
                <span aria-hidden="true" className="hairline h-4 min-w-0.5 rounded-r-[4px]" style={{ width: `${(row.count / largest) * 78}%`, backgroundColor: row.colour ?? 'var(--color-chart)' }} />
                <span className="shrink-0 tabular-nums">{format.number(row.count)}</span>
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
