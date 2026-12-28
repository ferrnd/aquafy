import { useFormatter, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import type { FishDetail } from '@/lib/client-api';
import { formatLength, formatRange } from '@/lib/measure';
import { Facts } from './facts';
import { FishTexts } from './fish-texts';

const PRICE_KINDS = ['FISH', 'TANK', 'EQUIPMENT', 'FOOD_MONTHLY', 'MAINTENANCE_MONTHLY'] as const;

/** Care sheet with observed prices. Species without care data get only the warning. */
export function AquariumSheet({ fish }: { fish: FishDetail }) {
  const t = useTranslations('fish.aquarium');
  const fishText = useTranslations('fish');
  const e = useTranslations('enums');
  const format = useFormatter();
  const number = format.number;
  const care = fish.aquarium;
  const hasCare = care && (care.minVolumeL || care.minTankLengthCm || care.difficulty);
  const yesNo = (value: boolean | null | undefined, yes: string, no: string) => (value == null ? null : value ? yes : no);
  const answer = useTranslations('fish.conservation');
  const intensity = (value: 'LOW' | 'MODERATE' | 'HIGH' | null) => value && e(`intensity.${value}`);
  const money = (value: number, currency: string) => number(value, { style: 'currency', currency, maximumFractionDigits: value % 1 ? 2 : 0 });

  return (
    <>
      {!hasCare && <p className="max-w-[68ch] text-lg">{t('notKept')}</p>}
      <FishTexts fish={fish} sections={['AQUARIUM']} />
      {hasCare && (
        <>
          {care.provenance !== 'EDITORIAL' && <p className="mt-4 max-w-[68ch] rounded-3xl bg-caution-soft px-5 py-4">{t('partial')}</p>}
          <dl className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {(
              [
                [t('suitability'), care.suitability && e(`suitability.${care.suitability}`)],
                [t('difficulty'), care.difficulty && e(`difficulty.${care.difficulty}`)],
                [
                  t('tank'),
                  [care.minVolumeL && `${number(care.minVolumeL)} L`, care.minTankLengthCm && t('tankLength', { value: formatLength(care.minTankLengthCm, number) })]
                    .filter(Boolean)
                    .join(', '),
                ],
                [t('group'), care.minGroup && t('groupValue', { count: care.minGroup })],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="panel flex flex-col justify-between gap-5 bg-plate p-5">
                <dt className="text-[0.95rem] text-muted">{label}</dt>
                <dd className="mt-1 title text-xl leading-snug">{value || '—'}</dd>
              </div>
            ))}
          </dl>
          <h3 className="mt-10 mb-3 text-xl">{t('conditions')}</h3>
          <Facts
            items={[
              [t('temperature'), formatRange(care.temperatureC, '°C', number)],
              [t('ph'), formatRange(care.ph, '', number)],
              [t('hardness'), formatRange(care.hardnessDh, '°dH', number)],
              ...(fish.waters.includes('SALT') || care.salinitySg.min
                ? [[t('salinity'), care.salinitySg.min && [care.salinitySg.min, care.salinitySg.max].filter(Boolean).map((value) => number(value!, { minimumFractionDigits: 3 })).join('–')] as [string, string | null]]
                : []),
              [t('waterChange'), care.waterChangeDays && t('everyDays', { count: care.waterChangeDays })],
            ]}
          />
          <h3 className="mt-10 mb-3 text-xl">{t('setup')}</h3>
          <Facts
            items={[
              [t('filtration'), intensity(care.filtration)],
              [t('flow'), intensity(care.waterFlow)],
              [t('lighting'), intensity(care.lighting)],
              [t('substrate'), care.substrate && e(`substrate.${care.substrate}`)],
              [t('plants'), yesNo(care.plantSafe, t('plantsYes'), t('plantsNo'))],
            ]}
          />
          <h3 className="mt-10 mb-3 text-xl">{t('behaviour')}</h3>
          <Facts
            items={[
              [t('temperament'), care.temperament && e(`temperament.${care.temperament}`)],
              [t('territorial'), yesNo(care.territorial, answer('yes'), answer('no'))],
              [t('finNipper'), yesNo(care.finNipper, answer('yes'), answer('no'))],
              [t('shrimp'), yesNo(care.shrimpSafe, t('shrimpYes'), t('shrimpNo'))],
              [t('breeding'), care.breedingDifficulty && e(`difficulty.${care.breedingDifficulty}`)],
            ]}
          />
          <Link href={`/aquarium?ids=${fish.id}`} className="button mt-8">
            {fishText('checkTank')}
          </Link>
          <h3 className="mt-12 mb-1 text-xl">{t('prices')}</h3>
          <p className="max-w-[68ch] text-[0.95rem] text-muted">{t('priceNote')}</p>
          <dl className="mt-4">
            {PRICE_KINDS.map((kind) => {
              const prices = fish.prices.filter((price) => price.kind === kind);
              return (
                <div key={kind} className="grid gap-x-6 border-t border-line py-3 sm:grid-cols-[16rem_1fr]">
                  <dt>{e(`priceKind.${kind}`)}</dt>
                  {prices.length === 0 && <dd className="text-muted">{t('unavailable')}</dd>}
                  {prices.map((price) => (
                    <dd key={price.sourceUrl} className="sm:col-start-2">
                      <span className="font-semibold">
                        {money(price.min, price.currency)}
                        {price.max !== price.min && ` – ${money(price.max, price.currency)}`}
                      </span>{' '}
                      <span className="text-[0.95rem] text-muted">
                        <a href={price.sourceUrl} rel="noreferrer nofollow" className="underline underline-offset-2">
                          {price.sourceName}
                        </a>
                        , {t('region')}. {t('observed', { date: format.dateTime(new Date(price.observedAt), { dateStyle: 'medium', timeZone: 'UTC' }) })}
                      </span>
                    </dd>
                  ))}
                </div>
              );
            })}
          </dl>
          <p className="mt-6 max-w-[68ch]">{t('ethics')}</p>
        </>
      )}
    </>
  );
}
