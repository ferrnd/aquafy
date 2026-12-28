import { getFormatter, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import { data, type FishDetail } from '@/lib/api';
import { DEPTH_STOPS, depthPosition, formatDepth } from '@/lib/measure';
import { displayName } from '@/lib/names';
import { FishArt } from './fish-art';

const SPECIES = [
  'paracanthurus-hepatus',
  'carcharias-taurus',
  'megachasma-pelagios',
  'thunnus-thynnus',
  'rhincodon-typus',
  'xiphias-gladius',
  'melanocetus-johnsonii',
  'eurypharynx-pelecanoides',
];

/** A water column with eight fishes placed at their greatest recorded depth. */
export async function DepthDescent({ locale }: { locale: AppLocale }) {
  const [t, format, found] = await Promise.all([
    getTranslations('home'),
    getFormatter(),
    Promise.all(SPECIES.map((slug) => data<FishDetail>(`/fish/slug/${slug}`, { locale }))),
  ]);
  const fishes = found.filter((fish) => fish.depthM.max !== null).sort((a, b) => a.depthM.max! - b.depthM.max!);
  return (
    <section className="on-dark panel mx-[clamp(0.5rem,2.5vw,2rem)] bg-[linear-gradient(oklch(0.5_0.17_250),oklch(0.42_0.17_258)_20%,oklch(0.31_0.12_262)_45%,oklch(0.2_0.06_264)_72%,oklch(0.13_0.03_265))] text-ink">
      <div className="wrap pt-16 pb-24 md:pt-24">
        <h2 className="giant max-w-5xl">{t('descent')}</h2>
        <p className="mt-6 max-w-xl text-xl">{t('descentText')}</p>
        <div className="column relative mt-10 h-[92rem] md:h-[88rem]">
          <p aria-hidden="true" className="depth-meter title sticky top-1/2 z-1 ml-auto w-fit -translate-y-1/2 rounded-full bg-signal px-5 py-2 text-xl text-carbon tabular-nums" />
          <div aria-hidden="true">
            {DEPTH_STOPS.slice(1).map((stop) => {
              const distance = fishes.map((fish) => Math.abs(depthPosition(fish.depthM.max!) - depthPosition(stop)));
              // On a phone the mark stays short, on the side away from the closest name.
              const nearLeft = distance.indexOf(Math.min(...distance)) % 2 === 0;
              return (
                <span key={stop} className={`absolute w-14 border-t border-white/25 text-sm md:inset-x-0 md:w-auto md:text-left ${nearLeft ? 'right-0 text-right' : 'left-0'}`} style={{ top: `${depthPosition(stop) * 100}%` }}>
                  {formatDepth(stop, format.number)}
                </span>
              );
            })}
          </div>
          <ol>
            {fishes.map((fish, index) => (
              <li
                key={fish.id}
                className={`group absolute w-[46%] max-w-72 -translate-y-1/2 ${['left-0 md:left-[12%]', 'right-0 md:right-[6%]', 'left-0 md:left-[38%]', 'right-0 md:right-[18%]'][index % 4]}`}
                style={{ top: `${depthPosition(fish.depthM.max!) * 100}%` }}
              >
                <FishArt fish={fish} sizes="290px" decorative className="mx-auto max-h-28 drop-shadow-[0_0_18px_oklch(0.8_0.12_240/0.45)] transition-transform duration-500 group-hover:-translate-x-3" />
                <p className="mt-2 text-center leading-snug">
                  <Link href={`/species/${fish.slug}`} className="font-semibold after:absolute after:inset-0 group-hover:underline">
                    {displayName(fish, locale)}
                  </Link>
                  <span className="block">{formatDepth(fish.depthM.max!, format.number)}</span>
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
