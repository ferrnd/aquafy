import Image from 'next/image';
import { useLocale, useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import type { FishCard } from '@/lib/client-api';
import { pictureKind } from '@/lib/measure';
import { displayName } from '@/lib/names';
import { Photo } from './photo';

// One outline per FishBase body shape, facing left, on a 200 by 90 canvas.
const SHAPES = {
  FUSIFORM: 'M6 46C24 26 58 18 92 20l18-12c4-1 8 0 9 3l2 13c16 4 28 10 38 17l30-19c-5 14-6 32 0 46l-30-17c-11 8-25 14-41 17l-14 11c-4 2-8 0-8-4l1-6C60 70 26 64 6 46Z',
  ELONGATED: 'M4 46c14-12 34-17 58-17l14-9c3-1 6 0 7 2l5 7c30 1 56 5 78 12l28-13c-4 11-4 26 0 37l-28-13c-22 6-50 9-80 9l-9 7c-3 1-6 0-6-3l-1-5C42 59 18 56 4 46Z',
  EEL_LIKE: 'M4 40c10-9 26-10 42-4 22 8 34 22 56 22 24 0 36-20 60-20 14 0 26 5 34 11-10-2-20-2-30 2-22 9-38 21-64 21-28 0-42-17-62-23-14-4-26-3-36-9Z',
  SHORT_DEEP: 'M14 48C28 26 48 14 66 11c14-8 34-10 52-7-6 5-7 10-5 15 14 6 24 14 32 23l30-13c-5 12-5 28 0 40l-30-13c-9 9-20 16-33 20-1 5 1 9 6 12-18 2-36 0-48-8C48 77 28 69 14 48Z',
  OTHER: 'M8 48c8-17 30-29 58-30 34-1 60 10 78 24l44-7c-7 6-10 10-10 13s3 7 10 12l-44-6C126 68 100 79 66 78 38 77 16 65 8 48Z',
};

/** Sets the color that `tint` and other fish-colored parts read. */
export const tintOf = (fish: FishCard) => (fish.cutout?.color ? ({ '--fish': fish.cutout.color } as CSSProperties) : undefined);

/**
 * The reviewed cutout of the species, or its best photo. A fish without both
 * gets an outline of its body shape, labelled as an illustration. No picture
 * ever shows another species.
 */
export function FishArt({
  fish,
  sizes,
  decorative = false,
  priority = false,
  className = '',
}: {
  fish: FishCard;
  sizes: string;
  decorative?: boolean;
  priority?: boolean;
  className?: string;
}) {
  const t = useTranslations('card');
  const locale = useLocale();
  if (fish.cutout) {
    return (
      <Image
        src={fish.cutout.url}
        width={fish.cutout.width ?? 640}
        height={fish.cutout.height ?? 320}
        sizes={sizes}
        priority={priority}
        alt={decorative ? '' : t(`${pictureKind(fish) ?? 'cutout'}Alt`, { name: displayName(fish, locale) })}
        className={`h-auto w-auto max-w-full object-contain ${className}`}
      />
    );
  }
  if (fish.photo) {
    return (
      <Photo
        src={fish.photo.url}
        width={300}
        height={200}
        sizes={sizes}
        priority={priority}
        alt={decorative ? '' : t('photoAlt', { name: displayName(fish, locale), author: fish.photo.author })}
        className={`aspect-[3/2] h-auto w-auto max-w-full rounded-xl object-cover ${className}`}
      />
    );
  }
  // The outlines are of fishes. Bubbles stand in for the other animals.
  const isFish = fish.group === 'FISH';
  return (
    <svg
      viewBox="0 0 200 92"
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : t(isFish ? 'illustration' : 'noPicture')}
      className={`h-auto w-full text-rule ${className}`}
    >
      {isFish ? (
        <>
          <path d={SHAPES[fish.bodyShape ?? 'OTHER']} fill="currentColor" />
          <circle cx={fish.bodyShape === 'EEL_LIKE' ? 18 : 30} cy={fish.bodyShape === 'EEL_LIKE' ? 40 : 42} r="2.4" className="fill-plate" />
        </>
      ) : (
        <g fill="none" stroke="currentColor" strokeWidth="4">
          <circle cx="82" cy="58" r="22" />
          <circle cx="122" cy="40" r="14" />
          <circle cx="104" cy="16" r="8" />
        </g>
      )}
    </svg>
  );
}
