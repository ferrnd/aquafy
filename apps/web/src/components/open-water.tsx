import { getTranslations } from 'next-intl/server';
import type { CSSProperties, ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import { data, type FishDetail } from '@/lib/api';
import { displayName } from '@/lib/names';
import { FishArt } from './fish-art';
import { PauseIcon, PlayIcon } from './icons';

/** Far fishes first: slug, height in the water, width, seconds to cross, head start, place when still. */
const SWIMMERS = [
  ['carcharodon-carcharias', '13%', 'clamp(13rem, 27vw, 27rem)', 64, 0.42, '58vw'],
  ['coryphaena-hippurus', '40%', 'clamp(7rem, 12vw, 12rem)', 47, 0.8, '4vw'],
  ['pseudanthias-squamipinnis', '26%', 'clamp(4rem, 7vw, 7rem)', 40, 0.12, '78vw'],
  ['zanclus-cornutus', '13%', 'clamp(6rem, 11vw, 11rem)', 43, 0.76, '9vw'],
  ['balistoides-conspicillum', '45%', 'clamp(7rem, 13vw, 13rem)', 38, 0.3, '66vw'],
  ['zebrasoma-flavescens', '19%', 'clamp(8rem, 14vw, 14rem)', 34, 0.6, '30vw'],
  ['gramma-loreto', '50%', 'clamp(5rem, 8vw, 8rem)', 31, 0.55, '45vw'],
  ['amphiprion-ocellaris', '37%', 'clamp(6rem, 11vw, 11rem)', 29, 0.02, '86vw'],
  ['paracanthurus-hepatus', '24%', 'clamp(11rem, 21vw, 21rem)', 27, 0.38, '50vw'],
] as const;

/** Real cutouts swimming across the page, all in CSS. Each one opens its species. */
export async function OpenWater({ locale, children }: { locale: AppLocale; children: ReactNode }) {
  const [t, ...found] = await Promise.all([
    getTranslations('home'),
    ...SWIMMERS.map(([slug]) => data<FishDetail>(`/fish/slug/${slug}`, { locale })),
  ]);
  return (
    <section className="water relative isolate -mt-19 flex min-h-[44rem] flex-col justify-end overflow-hidden lg:min-h-[min(100svh,60rem)]">
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <div className="rays" />
        {/* On a phone the title is taller, so the fishes keep to the upper half. */}
        <div className="absolute inset-x-0 top-0 h-full max-md:h-[62%]">
          {SWIMMERS.map(([slug, y, width, seconds, start, x], index) => {
            const fish = found[index]!;
            return (
              <Link
                key={slug}
                href={`/species/${slug}`}
                tabIndex={-1}
                prefetch={false}
                title={displayName(fish, locale)}
                className="swimmer"
                style={{ '--y': y, '--w': width, '--t': `${seconds}s`, '--d': `${-seconds * start}s`, '--x': x, '--beat': `${(seconds / 22).toFixed(2)}s` } as CSSProperties}
              >
                <FishArt fish={fish} sizes="(min-width: 1024px) 27vw, 13rem" decorative priority={index === 8} className="block w-full!" />
              </Link>
            );
          })}
        </div>
      </div>
      <div className="wrap pointer-events-none pb-10 *:pointer-events-auto lg:pb-14">{children}</div>
      <label className="absolute right-[clamp(1rem,3.5vw,3rem)] bottom-6 grid size-12 cursor-pointer place-items-center rounded-full border border-line bg-surface has-focus-visible:outline-3 has-focus-visible:outline-accent motion-reduce:hidden max-lg:top-24 max-lg:bottom-auto">
        <input type="checkbox" className="pause peer sr-only" aria-label={t('pause')} />
        <PauseIcon className="peer-checked:hidden" />
        <PlayIcon className="hidden peer-checked:block" />
      </label>
    </section>
  );
}
