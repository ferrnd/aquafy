import { useFormatter, useLocale, useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import type { FishCard } from '@/lib/client-api';
import { formatLength, widthPerLength } from '@/lib/measure';
import { displayName } from '@/lib/names';
import { FishArt } from './fish-art';

/** An adult, 175 units tall, swimming horizontally, so lengths compare directly. */
export function Diver({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 175 44" aria-hidden="true" className={className} style={style} fill="currentColor">
      <circle cx="13" cy="17" r="10" />
      <path d="M26 12c16-7 34-7 50-2l38 8 32 1 27-8c3-1 3 2 1 4l-14 11c-3 2-7 3-11 3l-36 1c-13 1-25 2-36 0l-24-3c-10-1-20-3-27-6-4-2-4-7 0-9Z" />
      <path d="M36 4h36c4 0 6 2 6 5H31c0-3 2-5 5-5Z" />
      <path d="M44 24c4 7 0 14-10 17-4 1-6-3-3-5 5-3 6-7 3-12Z" />
    </svg>
  );
}

function Hand({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 92" aria-hidden="true" className={className} fill="currentColor">
      <path d="M180 26v44c-18 2-32 6-46 13-16 8-38 8-56 2-8-3-6-10 2-10h12c-20 1-48 2-66 0-9-1-9-10 0-11l52-2c-22 0-46-1-62-4-9-2-8-11 1-11l64 3-60-9c-9-2-7-11 2-10l66 8-46-12c-9-3-5-11 3-9l56 13c-6-7-12-16-14-24-1-7 6-9 10-3 8 13 20 21 34 22 16 1 32 0 48 0Z" />
    </svg>
  );
}

/** The species drawn at the same scale as a person or a hand. */
export function BodyScale({ fish }: { fish: FishCard }) {
  const t = useTranslations('fish.body');
  const locale = useLocale();
  const format = useFormatter().number;
  if (!fish.maxLengthCm) return null;
  const isSmall = fish.maxLengthCm < 45;
  const reference = isSmall ? 18 : 175;
  const largest = Math.max(reference, fish.maxLengthCm);
  const width = (cm: number) => `${(cm / largest) * 100}%`;
  return (
    <figure className="rounded-[3px] bg-plate p-5">
      <div className={isSmall ? 'max-w-md space-y-5' : 'space-y-5'}>
        <div style={{ width: width(fish.maxLengthCm * widthPerLength(fish.cutout)) }} className="min-w-1.5">
          <FishArt fish={fish} sizes="(min-width: 1024px) 560px, 90vw" className="w-full!" />
        </div>
        <div style={{ width: width(reference) }} className="min-w-1.5 text-[#7d959f]">
          {isSmall ? <Hand className="w-full" /> : <Diver className="w-full" />}
        </div>
      </div>
      <figcaption className="mt-4 text-[0.95rem] text-muted">
        <strong className="font-semibold text-ink">
          {displayName(fish, locale)}, {formatLength(fish.maxLengthCm, format)}
        </strong>
        <br />
        {t(isSmall ? 'scaleHand' : 'scale')}
      </figcaption>
    </figure>
  );
}
