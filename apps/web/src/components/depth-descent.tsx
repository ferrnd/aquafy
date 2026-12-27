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
    <section className="on-dark bg-[linear-gradient(#0c6f8a,#0b4f78_22%,#0a3a59_48%,#0a2b42_75%,#0b2233)] text-white">
      <div className="wrap pt-16 pb-24 md:pt-24">
        <h2 className="text-3xl md:text-5xl">{t('descent')}</h2>
        <p className="mt-3 max-w-xl text-lg text-white/90">{t('descentText')}</p>
        <div className="relative mt-6 h-[92rem] md:h-[84rem]">
          <div aria-hidden="true">
            {DEPTH_STOPS.slice(1).map((stop) => (
              <span key={stop} className="absolute inset-x-0 border-t border-white/20 text-sm text-white/75" style={{ top: `${depthPosition(stop) * 100}%` }}>
                {formatDepth(stop, format.number)}
              </span>
            ))}
          </div>
          <ol>
            {fishes.map((fish, index) => (
              <li
                key={fish.id}
                className={`group absolute w-[46%] max-w-72 -translate-y-1/2 ${['left-0 md:left-[12%]', 'right-0 md:right-[6%]', 'left-0 md:left-[38%]', 'right-0 md:right-[18%]'][index % 4]}`}
                style={{ top: `${depthPosition(fish.depthM.max!) * 100}%` }}
              >
                <FishArt fish={fish} sizes="290px" decorative className="mx-auto max-h-28 drop-shadow-[0_0_14px_rgb(127_214_205/0.35)]" />
                <p className="mt-2 text-center leading-snug">
                  <Link href={`/fish/${fish.slug}`} className="font-medium after:absolute after:inset-0 group-hover:underline">
                    {displayName(fish, locale)}
                  </Link>
                  <span className="block text-white/85">{formatDepth(fish.depthM.max!, format.number)}</span>
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
