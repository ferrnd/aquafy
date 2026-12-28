import { useFormatter, useLocale, useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import type { FishCard } from '@/lib/client-api';
import { formatLength, isCurled, widthPerLength } from '@/lib/measure';
import { displayName } from '@/lib/names';
import { FishArt } from './fish-art';

/** An adult of 1.75 m, one unit for each centimetre. */
function Person() {
  return (
    <svg viewBox="0 0 56 175" aria-hidden="true" className="h-auto w-[calc(var(--cm)*56)] shrink-0 text-rule" fill="currentColor">
      <circle cx="28" cy="12" r="11.500" />
      <path d="M17 27h22c7 0 12 5 12 12v45c0 6-8 6-8 0V46h-2v122c0 9-12 9-12 0V98h-2v70c0 9-12 9-12 0V46h-2v38c0 6-8 6-8 0V39c0-7 5-12 12-12Z" />
    </svg>
  );
}

/** A bank card, the same 8.56 by 5.4 cm everywhere. */
function BankCard() {
  return (
    <div aria-hidden="true" className="relative h-[calc(var(--cm)*5.4)] w-[calc(var(--cm)*8.56)] shrink-0 rounded-[calc(var(--cm)*0.32)] bg-cobalt shadow-lg">
      <span className="absolute top-[36%] left-[10%] h-[20%] w-[15%] rounded-[20%] bg-signal" />
      <span className="absolute bottom-[14%] left-[10%] h-[7%] w-[52%] rounded-full bg-white/55" />
    </div>
  );
}

/**
 * Fishes drawn at one scale, beside a person or a bank card, on squares of a
 * round size. Drawn at the typical length: the record is one exceptional fish.
 */
export function SizeScene({ fishes, labels = false }: { fishes: FishCard[]; labels?: boolean }) {
  const t = useTranslations('fish.body');
  const locale = useLocale();
  const format = useFormatter().number;
  const items = fishes.flatMap((fish) => {
    if (!fish.typicalLength) return [];
    const { cm } = fish.typicalLength;
    // A curled eel is longer than its picture, so its outline stands in for it.
    const drawn = isCurled(fish) ? { ...fish, cutout: null } : fish;
    const width = cm * widthPerLength(drawn.cutout);
    return [{ fish: drawn, cm, width, height: (width * (drawn.cutout?.height ?? 92)) / (drawn.cutout?.width ?? 200) }];
  });
  if (!items.length) return null;
  const longest = Math.max(...items.map((item) => item.cm));
  const isSmall = longest < 45;
  const [referenceWidth, referenceHeight] = isSmall ? [8.56, 5.4] : [56, 175];
  const square = isSmall ? (longest < 12 ? 1 : 5) : longest < 300 ? 50 : 100;
  const scene = {
    '--across': referenceWidth + Math.max(...items.map((item) => item.width)),
    '--down': Math.max(referenceHeight, items.reduce((sum, item) => sum + item.height, 0)),
    '--square': square,
  } as CSSProperties;
  return (
    <figure>
      <div className="@container">
        <div className="scene grid-paper panel flex items-center gap-6 overflow-hidden p-6" style={scene}>
          {isSmall ? <BankCard /> : <Person />}
          <div className="min-w-0 space-y-5">
            {items.map(({ fish, cm, width }) => (
              <div key={fish.id}>
                <div style={{ width: `calc(var(--cm) * ${width})` }} className="min-w-1.5">
                  <FishArt fish={fish} sizes="(min-width: 1024px) 900px, 90vw" decorative={labels} className="w-full!" />
                </div>
                {labels && (
                  <p className="mt-1.5 text-[0.95rem] whitespace-nowrap">
                    {displayName(fish, locale)}, {formatLength(cm, format)}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-[0.95rem] text-muted">{t(isSmall ? 'scaleCard' : 'scalePerson', { square: formatLength(square, format) })}</figcaption>
    </figure>
  );
}

/** The species at its usual size, and how far the record is from it. */
export function BodyScale({ fish }: { fish: FishCard }) {
  const t = useTranslations('fish.body');
  const format = useFormatter().number;
  if (!fish.typicalLength || !fish.maxLengthCm) return null;
  const { cm, basis } = fish.typicalLength;
  return (
    <div>
      <SizeScene fishes={[fish]} />
      {basis === 'MAXIMUM' ? (
        <p className="mt-2 font-medium">{t('onlyRecord', { length: formatLength(cm, format) })}</p>
      ) : (
        <div className="mt-5">
          <div aria-hidden="true" className="h-3 overflow-hidden rounded-full bg-foam">
            <div className="h-full rounded-full bg-accent" style={{ width: `${(cm / fish.maxLengthCm) * 100}%` }} />
          </div>
          <p className="mt-2 flex flex-wrap justify-between gap-x-6">
            <strong className="font-semibold">{t(`size${basis}`, { length: formatLength(cm, format) })}</strong>
            <span className="text-muted">{t('record', { length: formatLength(fish.maxLengthCm, format) })}</span>
          </p>
        </div>
      )}
    </div>
  );
}
