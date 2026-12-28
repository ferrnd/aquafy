import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import type { FishCard as Fish } from '@/lib/client-api';
import { describeSize, formatLength, isCurled, pictureKind, scaleBar, widthPerLength } from '@/lib/measure';
import { commonName } from '@/lib/names';
import { FavoriteButton } from './favorite-button';
import { FishArt, tintOf } from './fish-art';
import { StatusBadge } from './iucn-badge';
import { Photo } from './photo';

/** A plate in the color of the animal: cutout with its real size, or a photo, then names and status. */
export function FishCard({ fish, priority = false, heading: Heading = 'h3' }: { fish: Fish; priority?: boolean; heading?: 'h2' | 'h3' | 'h4' }) {
  const t = useTranslations('card');
  const water = useTranslations('enums.water');
  const locale = useLocale();
  const format = useFormatter().number;
  const name = commonName(fish, locale);
  const ratio = (fish.cutout?.width ?? 0) / (fish.cutout?.height ?? 1);
  const bar = fish.typicalLength && ratio && !isCurled(fish) ? scaleBar(fish.typicalLength.cm) : null;
  const picture = pictureKind(fish);

  return (
    <article className="group relative flex h-full flex-col">
      {fish.photo ? (
        <div className="on-dark panel relative isolate aspect-[4/3] overflow-hidden bg-night text-ink">
          <Photo
            src={fish.photo.url}
            alt={t('photoAlt', { name: name ?? fish.scientificName, author: fish.photo.author })}
            fill
            priority={priority}
            sizes="(min-width: 1280px) 320px, (min-width: 640px) 33vw, 90vw"
            className="-z-20 object-cover transition-transform duration-700 ease-glide group-hover:scale-105"
          />
          <p className="absolute inset-x-0 bottom-0 truncate bg-linear-to-t from-black/70 to-transparent px-4 pt-8 pb-2.5 text-[0.8rem]">{t('credit', { author: fish.photo.author, license: fish.photo.license })}</p>
        </div>
      ) : (
      <div className="tint panel relative grid aspect-[4/3] grid-rows-[minmax(0,1fr)] place-items-center overflow-hidden px-6 pt-11 pb-10" style={tintOf(fish)}>
        <div className="@container-size relative grid h-full min-h-0 w-full grid-rows-[minmax(0,1fr)] place-items-center">
          <FishArt
            fish={fish}
            priority={priority}
            sizes="(min-width: 1280px) 320px, (min-width: 640px) 33vw, 90vw"
            className={`transition-[translate,rotate] duration-500 ease-glide group-hover:-translate-x-2 group-hover:-rotate-2 ${fish.cutout ? 'max-h-full' : 'max-w-[72%]'}`}
          />
          {bar && (
            <div className="absolute -bottom-6.5 -left-2 text-[0.8rem] leading-none" aria-hidden="true">
              {/* The picture fills the frame in one direction, so its size follows from the frame. */}
              <div className="mb-1 h-1.5 border-x border-b border-current" style={{ width: `calc(min(100cqw, 100cqh * ${ratio}) * ${bar.share / widthPerLength(fish.cutout)})` }} />
              {formatLength(bar.cm, format)}
            </div>
          )}
        </div>
        {!fish.cutout && <p className="absolute right-3 bottom-3 left-3 text-center text-[0.8rem]">{t(fish.group === 'FISH' ? 'illustration' : 'noPicture')}</p>}
        {picture && <p className="absolute right-4 bottom-3 text-[0.8rem]">{t(picture)}</p>}
      </div>
      )}
      <div className="flex flex-1 flex-col px-1 pt-4">
        <Heading className="text-xl leading-tight">
          <Link href={`/species/${fish.slug}`} className="transition-colors after:absolute after:inset-0 group-hover:text-accent">
            {name ?? <em>{fish.scientificName}</em>}
          </Link>
        </Heading>
        <p className="mt-1 text-muted">{name ? <span className="binomial">{fish.scientificName}</span> : t('noName')}</p>
        <p className="mt-2 text-[0.95rem] leading-snug">
          {fish.waters.length > 0 && <span className="block">{water(fish.waters.join('+') as 'FRESH')}</span>}
          {describeSize(fish, t, format)}
        </p>
        <div className="mt-auto pt-3">
          <StatusBadge fish={fish} />
        </div>
      </div>
      <FavoriteButton id={fish.id} name={name ?? fish.scientificName} className="absolute top-2 right-2" />
    </article>
  );
}

/** A grid of cards. As a shelf, phones get one row to swipe instead of a long column. */
export function FishGrid({
  fish,
  priority = 0,
  heading,
  columns = 'xs:grid-cols-2 md:grid-cols-3 xl:grid-cols-4',
  shelf = false,
}: {
  fish: Fish[];
  priority?: number;
  heading?: 'h2' | 'h3' | 'h4';
  columns?: string;
  shelf?: boolean;
}) {
  return (
    <ul className={`grid gap-x-5 gap-y-10 ${columns} ${shelf ? 'shelf' : ''}`}>
      {fish.map((item, index) => (
        <li key={item.id} className="rise">
          <FishCard fish={item} priority={index < priority} heading={heading} />
        </li>
      ))}
    </ul>
  );
}
