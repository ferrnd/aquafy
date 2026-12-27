import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { Diver } from '@/components/body-scale';
import { FishArt } from '@/components/fish-art';
import { IucnBadge } from '@/components/iucn-badge';
import { PageHeader } from '@/components/section';
import { SpeciesPicker } from '@/components/species-picker';
import { Link } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import { data, type FishDetail } from '@/lib/api';
import { formatDepth, formatLength, formatRange, formatWeight, widthPerLength } from '@/lib/measure';
import { pageMetadata } from '@/lib/metadata';
import { commonName, displayName } from '@/lib/names';
import { parseIds, selectedFish } from '@/lib/selection';

type Props = { params: Promise<{ locale: AppLocale }>; searchParams: Promise<{ ids?: string | string[] }> };

const DIVER_CM = 175;
// Neon and cardinal tetra, great sharks, food fishes of the Amazon.
const SUGGESTIONS = [
  ['paracheirodon-innesi', 'paracheirodon-axelrodi'],
  ['rhincodon-typus', 'galeocerdo-cuvier', 'mola-mola'],
  ['arapaima-gigas', 'phractocephalus-hemioliopterus', 'colossoma-macropomum'],
];

export async function generateMetadata({ params, searchParams }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'compare' });
  return pageMetadata({ locale, path: '/compare', title: t('title'), description: t('description'), noIndex: Boolean((await searchParams).ids) });
}

export default async function ComparePage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, f, e, format] = await Promise.all([getTranslations('compare'), getTranslations('fish'), getTranslations('enums'), getFormatter()]);
  const chosen = await selectedFish(parseIds((await searchParams).ids, 4), locale);
  const fishes = chosen.length > 1 ? await data<FishDetail[]>(`/fish/compare?ids=${chosen.map((fish) => fish.id).join(',')}`, { locale }) : [];
  const suggestions = fishes.length
    ? []
    : await Promise.all(SUGGESTIONS.map((slugs) => Promise.all(slugs.map((slug) => data<FishDetail>(`/fish/slug/${slug}`, { locale })))));
  const number = format.number;
  const largest = Math.max(DIVER_CM, ...fishes.map((fish) => fish.maxLengthCm ?? 0));

  const rows: [string, (fish: FishDetail) => ReactNode][] = [
    [t('length'), (fish) => fish.maxLengthCm && formatLength(fish.maxLengthCm, number)],
    [t('weight'), (fish) => fish.maxWeightG && formatWeight(fish.maxWeightG, number)],
    [f('identity.family'), (fish) => fish.family.name],
    [f('habitat.waters'), (fish) => fish.waters.length > 0 && e(`water.${fish.waters.join('+') as 'FRESH'}`)],
    [f('habitat.zone'), (fish) => fish.zone && e(`zone.${fish.zone}`)],
    [f('habitat.climate'), (fish) => fish.climate && e(`climate.${fish.climate}`)],
    [f('habitat.depth'), (fish) => fish.depthM.max !== null && f('habitat.depthMax', { max: formatDepth(fish.depthM.max, number) })],
    [f('diet.category'), (fish) => fish.diet.category && e(`diet.${fish.diet.category}`)],
    [t('lifespan'), (fish) => fish.longevityWildY && f('body.years', { count: fish.longevityWildY })],
    [f('conservation.status'), (fish) => <IucnBadge code={fish.iucn} />],
    [f('body.danger'), (fish) => fish.humanDanger && e(`danger.${fish.humanDanger}`)],
    [f('aquarium.suitability'), (fish) => fish.suitability && e(`suitability.${fish.suitability}`)],
    [f('aquarium.difficulty'), (fish) => fish.difficulty && e(`difficulty.${fish.difficulty}`)],
    [f('aquarium.tank'), (fish) => fish.aquarium?.minVolumeL && `${number(fish.aquarium.minVolumeL)} L`],
    [f('aquarium.temperature'), (fish) => formatRange(fish.aquarium?.temperatureC ?? fish.water.temperatureC, '°C', number)],
    [f('aquarium.ph'), (fish) => formatRange(fish.aquarium?.ph ?? fish.water.ph, '', number)],
    [f('aquarium.temperament'), (fish) => fish.aquarium?.temperament && e(`temperament.${fish.aquarium.temperament}`)],
  ];

  return (
    <>
      <PageHeader title={t('title')} lead={t('lead')} />
      <div className="wrap pb-24">
        <SpeciesPicker fish={chosen} max={4} label={t('add')} />
        {fishes.length === 0 ? (
          <>
            {chosen.length === 1 && <p className="mt-6 text-lg">{t('needTwo')}</p>}
            <h2 className="mt-14 text-2xl">{t('suggestions')}</h2>
            <ul className="mt-5 grid gap-4 md:grid-cols-3">
              {suggestions.map((group) => (
                <li key={group[0]!.id} className="relative rounded-[3px] bg-plate p-5 hover:bg-foam">
                  <div className="flex h-24 items-center gap-3">
                    {group.map((fish) => (
                      <FishArt key={fish.id} fish={fish} sizes="140px" decorative className="max-h-20 min-w-0 flex-1" />
                    ))}
                  </div>
                  <Link href={`/compare?ids=${group.map((fish) => fish.id).join(',')}`} className="mt-4 block font-medium after:absolute after:inset-0">
                    {format.list(group.map((fish) => displayName(fish, locale)))}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <section className="mt-12" aria-labelledby="scale">
              <h2 id="scale" className="text-2xl">
                {t('scale')}
              </h2>
              <div className="mt-4 space-y-6 overflow-hidden rounded-[3px] bg-plate p-5 md:p-8">
                {fishes.map(
                  (fish) =>
                    fish.maxLengthCm && (
                      <div key={fish.id}>
                        <div style={{ width: `${((fish.maxLengthCm * widthPerLength(fish.cutout)) / largest) * 100}%` }} className="min-w-1.5">
                          <FishArt fish={fish} sizes="(min-width: 1024px) 1100px, 90vw" decorative className="w-full!" />
                        </div>
                        <p className="mt-1.5 text-[0.95rem]">
                          {displayName(fish, locale)}, {formatLength(fish.maxLengthCm, number)}
                        </p>
                      </div>
                    ),
                )}
                <div>
                  <Diver className="text-[#7d959f]" style={{ width: `${(DIVER_CM / largest) * 100}%` }} />
                  <p className="mt-1.5 text-[0.95rem] text-muted">{t('diver')}</p>
                </div>
              </div>
            </section>
            <div className="mt-12 overflow-x-auto" tabIndex={0} role="region" aria-label={t('table')}>
              <table className="w-full min-w-[44rem] table-fixed text-left">
                <caption className="sr-only">{t('table')}</caption>
                <thead>
                  <tr className="align-bottom">
                    <th scope="col" className="sticky left-0 w-36 bg-white pb-3 font-normal text-muted md:w-52">
                      {t('trait')}
                    </th>
                    {fishes.map((fish) => (
                      <th key={fish.id} scope="col" className="px-3 pb-3 font-normal">
                        <Link href={`/fish/${fish.slug}`} className="font-serif text-xl leading-tight font-medium hover:text-teal">
                          {displayName(fish, locale)}
                        </Link>
                        {commonName(fish, locale) && <span className="binomial block text-muted">{fish.scientificName}</span>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([label, value]) => (
                    <tr key={label} className="border-t border-line align-top">
                      <th scope="row" className="sticky left-0 bg-white py-3 pr-3 font-normal text-muted">
                        {label}
                      </th>
                      {fishes.map((fish) => (
                        <td key={fish.id} className="px-3 py-3">
                          {value(fish) || <span className="text-muted">{f('unknown')}</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </>
  );
}
