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
    <figure className="on-dark panel bg-night p-6 text-ink">
      <figcaption>
        <span className="title text-xl">{t('depth')}</span>
        <span className="mt-1 block">{label}</span>
        {common.min !== null && common.max !== null && (
          <span className="block text-muted">
            {t('commonDepth', { min: formatDepth(common.min, format), max: formatDepth(common.max, format) })}
          </span>
        )}
      </figcaption>
      <div className="mt-5 flex h-80 gap-4" aria-hidden="true">
        <div className="relative w-14 shrink-0 text-right text-[0.8rem] text-muted">
          {DEPTH_STOPS.map((stop) => (
            <span key={stop} className="absolute right-0 -translate-y-1/2" style={{ top: `${depthPosition(stop) * 100}%` }}>
              {formatDepth(stop, format)}
            </span>
          ))}
        </div>
        <div className="relative flex-1 overflow-hidden rounded-2xl bg-[linear-gradient(oklch(0.8_0.12_225),oklch(0.55_0.19_255)_18%,oklch(0.42_0.17_260)_38%,oklch(0.24_0.08_263)_62%,oklch(0.1_0.02_265))]">
          {DEPTH_STOPS.slice(1, -1).map((stop) => (
            <span key={stop} className="absolute inset-x-0 border-t border-white/20" style={{ top: `${depthPosition(stop) * 100}%` }} />
          ))}
          <span
            className="absolute inset-x-3 min-h-2 rounded-xl bg-signal/35 ring-2 ring-signal"
            style={{ top: `${top}%`, height: `${Math.max(1.5, bottom - top)}%` }}
          />
        </div>
      </div>
    </figure>
  );
}
