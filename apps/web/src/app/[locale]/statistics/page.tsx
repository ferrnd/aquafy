import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { BarTable } from '@/components/bar-table';
import { ColumnChart } from '@/components/column-chart';
import { PageHeader } from '@/components/section';
import { Link } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import { data, type Statistics } from '@/lib/api';
import { pageMetadata } from '@/lib/metadata';
import { language } from '@/lib/names';

type Props = { params: Promise<{ locale: AppLocale }> };

/** Rendered on the first visit, then cached, so the build does not need the API. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'statistics' });
  return pageMetadata({ locale, path: '/statistics', title: t('title'), description: t('description') });
}

export default async function StatisticsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, e, format, statistics] = await Promise.all([getTranslations('statistics'), getTranslations('enums'), getFormatter(), data<Statistics>('/statistics')]);
  const { totals } = statistics;
  const lang = language(locale);
  const buckets = (rows: Statistics['length'], one: 'lengthBucket' | 'depthBucket', last: 'lengthLast' | 'depthLast') =>
    rows.map((row, index) => {
      const next = rows[index + 1];
      return {
        key: row.key,
        count: row.count,
        label: next ? t(one, { from: format.number(Number(row.key)), to: format.number(Number(next.key)) }) : t(last, { from: format.number(Number(row.key)) }),
      };
    });
  const table = { group: t('group'), value: t('count') };

  return (
    <>
      <PageHeader title={t('title')} lead={t('lead')} />
      <div className="wrap pb-24">
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              [totals.species, t('species')],
              [totals.families, t('families', { orders: totals.orders })],
              [totals.countries, t('countries')],
              [totals.photos, t('photos', { species: totals.speciesWithPhotos })],
              [totals.brazilian, t('brazil')],
              [totals.references, t('references')],
            ] as const
          ).map(([value, label]) => (
            <div key={label} className="panel flex flex-col-reverse justify-between gap-6 bg-plate p-6">
              <dt className="text-muted">{label}</dt>
              <dd className="title text-[clamp(2.75rem,5vw,4.5rem)] tabular-nums">{format.number(value)}</dd>
            </div>
          ))}
        </dl>

        <div className="grid gap-x-16 gap-y-20 pt-16 lg:grid-cols-2">
          <Chart title={t('decades')} note={t('decadesNote')} wide>
            <ColumnChart
              caption={t('decades')}
              labelEvery={5}
              columns={statistics.describedByDecade.map((row) => ({ key: row.key, label: t('decadeLabel', { decade: row.key }), count: row.count }))}
            />
          </Chart>
          <Chart title={t('length')} note={t('lengthNote')}>
            <BarTable caption={t('length')} {...table} rows={buckets(statistics.length, 'lengthBucket', 'lengthLast')} />
          </Chart>
          <Chart title={t('groups')} note={t('groupsNote')}>
            <BarTable caption={t('groups')} {...table} rows={statistics.groups.map((row) => ({ key: row.key, count: row.count, label: e(`group.${row.key as 'FISH'}`) }))} />
          </Chart>
          <Chart title={t('familiesTitle')}>
            <BarTable
              caption={t('familiesTitle')}
              {...table}
              rows={statistics.families.slice(0, 10).map((family) => ({
                key: family.name,
                count: family.count,
                label: (
                  <Link href={`/families/${family.name.toLowerCase()}`} className="inline-block py-0.5 hover:text-accent hover:underline">
                    {family.names[lang] ?? family.name}
                  </Link>
                ),
              }))}
            />
          </Chart>
          <Chart title={t('water')} note={t('waterNote')}>
            <BarTable caption={t('water')} {...table} rows={statistics.water.map((row) => ({ key: row.key, count: row.count, label: e(`water.${row.key as 'FRESH'}`) }))} />
          </Chart>
          <Chart title={t('climate')}>
            <BarTable caption={t('climate')} {...table} rows={statistics.climate.map((row) => ({ key: row.key, count: row.count, label: e(`climate.${row.key as 'POLAR'}`) }))} />
          </Chart>
          <Chart title={t('depth')}>
            <BarTable caption={t('depth')} {...table} rows={buckets(statistics.depth, 'depthBucket', 'depthLast')} />
          </Chart>
        </div>
      </div>
    </>
  );
}

function Chart({ title, note, wide = false, children }: { title: string; note?: string; wide?: boolean; children: ReactNode }) {
  return (
    <section className={wide ? 'lg:col-span-2' : ''}>
      <h2 className="text-3xl">{title}</h2>
      {note && <p className="mt-2 max-w-[60ch] text-muted">{note}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}
