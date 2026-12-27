import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import type { FishCard as Fish } from '@/lib/client-api';
import { formatLength, scaleBar, widthPerLength } from '@/lib/measure';
import { commonName } from '@/lib/names';
import { FavoriteButton } from './favorite-button';
import { FishArt } from './fish-art';
import { IucnBadge } from './iucn-badge';

/** A specimen plate: cutout, scale bar with the real size, names and status. */
export function FishCard({ fish, priority = false, heading: Heading = 'h3' }: { fish: Fish; priority?: boolean; heading?: 'h2' | 'h3' | 'h4' }) {
  const t = useTranslations('card');
  const water = useTranslations('enums.water');
  const locale = useLocale();
  const format = useFormatter().number;
  const name = commonName(fish, locale);
  const ratio = (fish.cutout?.width ?? 0) / (fish.cutout?.height ?? 1);
  // A curled eel is longer than its picture, so it gets no scale.
  const bar = fish.maxLengthCm && ratio && (fish.bodyShape !== 'EEL_LIKE' || ratio > 4) ? scaleBar(fish.maxLengthCm) : null;

  return (
    <article className="group relative flex h-full flex-col">
      <div className="relative grid aspect-[4/3] grid-rows-[minmax(0,1fr)] place-items-center overflow-hidden rounded-[3px] bg-plate px-6 pt-10 pb-9 transition-colors group-hover:bg-foam">
        <div className="@container-size relative grid h-full min-h-0 w-full grid-rows-[minmax(0,1fr)] place-items-center">
          <FishArt fish={fish} priority={priority} sizes="(min-width: 1280px) 280px, (min-width: 640px) 33vw, 90vw" className={fish.cutout ? 'max-h-full' : 'max-w-[72%]'} />
          {bar && (
            <div className="absolute -bottom-6.5 -left-3 text-[0.8rem] leading-none text-muted" aria-hidden="true">
              {/* The picture fills the frame in one direction, so its size follows from the frame. */}
              <div className="mb-1 h-1.5 border-x border-b border-current" style={{ width: `calc(min(100cqw, 100cqh * ${ratio}) * ${bar.share / widthPerLength(fish.cutout)})` }} />
              {formatLength(bar.cm, format)}
            </div>
          )}
        </div>
        {!fish.cutout && <p className="absolute right-3 bottom-2 left-3 text-center text-[0.8rem] text-muted">{t('illustration')}</p>}
      </div>
      <div className="flex flex-1 flex-col pt-3">
        <Heading className="text-xl leading-snug">
          <Link href={`/fish/${fish.slug}`} className="after:absolute after:inset-0 group-hover:text-teal">
            {name ?? <em>{fish.scientificName}</em>}
          </Link>
        </Heading>
        <p className="text-muted">{name ? <span className="binomial">{fish.scientificName}</span> : t('noName')}</p>
        <p className="mt-1 text-[0.95rem]">
          {[fish.waters.length ? water(fish.waters.join('+') as 'FRESH') : null, fish.maxLengthCm ? t('upTo', { length: formatLength(fish.maxLengthCm, format) }) : null]
            .filter(Boolean)
            .join(', ')}
        </p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <IucnBadge code={fish.iucn} />
        </div>
      </div>
      <FavoriteButton id={fish.id} name={name ?? fish.scientificName} className="absolute top-1.5 right-1.5" />
    </article>
  );
}

export function FishGrid({
  fish,
  priority = 0,
  heading,
  columns = 'xs:grid-cols-2 md:grid-cols-3 xl:grid-cols-4',
}: {
  fish: Fish[];
  priority?: number;
  heading?: 'h2' | 'h3' | 'h4';
  columns?: string;
}) {
  return (
    <ul className={`grid gap-x-6 gap-y-10 ${columns}`}>
      {fish.map((item, index) => (
        <li key={item.id}>
          <FishCard fish={item} priority={index < priority} heading={heading} />
        </li>
      ))}
    </ul>
  );
}
