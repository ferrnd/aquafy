import { useFormatter, useTranslations } from 'next-intl';
import { DEPTH_STOPS, depthPosition, formatDepth } from '@/lib/measure';

type Range = { min: number | null; max: number | null };

/** Water column from the surface to the deepest trench, with the range of the species marked. */
export function DepthGauge({ depth, common }: { depth: Range; common: Range }) {
  const t = useTranslations('fish.habitat');
  const format = useFormatter().number;
  if (depth.max === null) return null;
  const top = depthPosition(depth.min ?? 0) * 100;
  const bottom = depthPosition(depth.max) * 100;
  const label =
    depth.min === null
      ? t('depthMax', { max: formatDepth(depth.max, format) })
      : t('depthRange', { min: formatDepth(depth.min, format), max: formatDepth(depth.max, format) });
  return (
    <figure className="on-dark rounded-[3px] bg-abyss p-5 text-white">
      <figcaption>
        <span className="font-serif text-xl">{t('depth')}</span>
        <span className="mt-1 block text-white/85">{label}</span>
        {common.min !== null && common.max !== null && (
          <span className="block text-white/70">
            {t('commonDepth', { min: formatDepth(common.min, format), max: formatDepth(common.max, format) })}
          </span>
        )}
      </figcaption>
      <div className="mt-5 flex h-80 gap-4" aria-hidden="true">
        <div className="relative w-14 shrink-0 text-right text-[0.8rem] text-white/70">
          {DEPTH_STOPS.map((stop) => (
            <span key={stop} className="absolute right-0 -translate-y-1/2" style={{ top: `${depthPosition(stop) * 100}%` }}>
              {formatDepth(stop, format)}
            </span>
          ))}
        </div>
        <div className="relative flex-1 bg-[linear-gradient(#5fbcc7,#1580a0_18%,#0b4f78_38%,#072a40_62%,#020a10)]">
          {DEPTH_STOPS.slice(1, -1).map((stop) => (
            <span key={stop} className="absolute inset-x-0 border-t border-white/20" style={{ top: `${depthPosition(stop) * 100}%` }} />
          ))}
          <span
            className="absolute inset-x-3 min-h-1.5 rounded-[3px] bg-white/25 ring-2 ring-white"
            style={{ top: `${top}%`, height: `${Math.max(1.5, bottom - top)}%` }}
          />
        </div>
      </div>
    </figure>
  );
}
