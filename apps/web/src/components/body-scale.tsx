'use client';

import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { useId, useState, type CSSProperties } from 'react';
import type { FishCard } from '@/lib/client-api';
import { fitsPicture, formatLength, widthPerLength } from '@/lib/measure';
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
 * With `drawn`, one fish has that length in a scene with room for its record,
 * so the person and the squares keep their size while it changes.
 */
export function SizeScene({ fishes, labels = false, drawn }: { fishes: FishCard[]; labels?: boolean; drawn?: number }) {
  const t = useTranslations('fish.body');
  const locale = useLocale();
  const format = useFormatter().number;
  const items = fishes.flatMap((fish) => {
    if (!fish.typicalLength) return [];
    const cm = drawn ?? fish.typicalLength.cm;
    const room = drawn ? fish.maxLengthCm! : cm;
    // An outline or a plain ruler stands in for a picture that tells nothing about the size.
    const shown = { ...fish, cutout: fitsPicture(fish) ? fish.cutout : null, photo: null };
    // The bell of a jellyfish is measured across, whatever hangs below it.
    const perLength = fish.lengthType === 'WD' ? 1 : widthPerLength(shown);
    const roomWidth = room * perLength;
    const roomHeight = (roomWidth * (shown.cutout?.height ?? 92)) / (shown.cutout?.width ?? 200);
    return [{ fish: shown, cm, room, width: cm * perLength, roomWidth, roomHeight }];
  });
  if (!items.length) return null;
  const longest = Math.max(...items.map((item) => item.room));
  const isSmall = longest < 90 && fishes.every((fish) => (fish.typicalLength?.cm ?? 0) < 45);
  const [referenceWidth, referenceHeight] = isSmall ? [8.56, 5.4] : [56, 175];
  const square = isSmall ? (longest < 12 ? 1 : 5) : longest < 300 ? 50 : longest < 1500 ? 100 : 500;
  const scene = {
    '--across': referenceWidth + Math.max(...items.map((item) => item.roomWidth)),
    '--down': Math.max(referenceHeight, items.reduce((sum, item) => sum + item.roomHeight, 0)),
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
                  {fish.cutout || fish.group === 'FISH' ? (
                    <FishArt fish={fish} sizes="(min-width: 1024px) 900px, 90vw" decorative={labels} className="w-full!" />
                  ) : (
                    <div className="h-4 border-x-3 border-accent bg-[linear-gradient(var(--color-accent),var(--color-accent))] bg-size-[100%_3px] bg-center bg-no-repeat" />
                  )}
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
      <figcaption className="mt-3 text-[0.95rem] text-muted">
        {t(isSmall ? 'scaleCard' : 'scalePerson', { square: formatLength(square, format) })}
        {fishes.some((fish) => fish.group !== 'FISH' && fish.cutout && !fitsPicture(fish)) && ` ${t('ruler')}`}
      </figcaption>
    </figure>
  );
}

/** The species beside a person, with a slider from its usual size to the record. */
export function BodyScale({ fish }: { fish: FishCard }) {
  const t = useTranslations('fish.body');
  const format = useFormatter().number;
  const id = useId();
  const [share, setShare] = useState(0);
  if (!fish.typicalLength || !fish.maxLengthCm) return null;
  const { cm, basis } = fish.typicalLength;
  if (basis === 'MAXIMUM') {
    return (
      <div>
        <SizeScene fishes={[fish]} />
        <p className="mt-2 font-medium">{t(fish.lived ? 'onlyEstimate' : 'onlyRecord', { length: formatLength(cm, format) })}</p>
      </div>
    );
  }
  const drawn = cm + (fish.maxLengthCm - cm) * share;
  const length = formatLength(drawn, format);
  return (
    <div>
      <SizeScene fishes={[fish]} drawn={drawn} />
      <div className="mt-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6">
          <label htmlFor={id} className="font-medium">
            {t('drag')}
          </label>
          <output htmlFor={id} className="title text-3xl tabular-nums">
            {length}
          </output>
        </div>
        <input
          id={id}
          type="range"
          min="0"
          max="1"
          step="0.005"
          value={share}
          aria-valuetext={length}
          onChange={(event) => setShare(Number(event.target.value))}
          className="slider"
          style={{ '--share': share } as CSSProperties}
        />
        <p className="flex flex-wrap justify-between gap-x-6">
          <strong className="font-semibold">{t(fish.lived ? 'lowEstimate' : `size${basis}`, { length: formatLength(cm, format) })}</strong>
          <span className="text-muted">{t(fish.lived ? 'highEstimate' : 'record', { length: formatLength(fish.maxLengthCm, format) })}</span>
        </p>
      </div>
    </div>
  );
}
