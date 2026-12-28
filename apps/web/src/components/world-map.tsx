import { geoEqualEarth, geoPath } from 'd3-geo';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import world from 'world-atlas/countries-110m.json';
import type { FishDetail } from '@/lib/client-api';
import { language } from '@/lib/names';

const WIDTH = 960;
const HEIGHT = 452;
const topology = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
const land = feature(topology, topology.objects.countries).features.filter((country) => country.properties.name !== 'Antarctica');
const projection = geoEqualEarth().fitSize([WIDTH, HEIGHT], { type: 'FeatureCollection', features: land });
const path = geoPath(projection).digits(1);
const shapes = land.map((country) => ({ id: Number(country.id), d: path(country) ?? '' }));
const mapped = new Set(shapes.map((shape) => shape.id));

const GROUPS = { native: 'fill-chart bg-chart', introduced: 'fill-chart-warm bg-chart-warm', uncertain: 'fill-rule bg-rule' };
const groupOf = (status: FishDetail['countries'][number]['status']): keyof typeof GROUPS =>
  status === 'NATIVE' || status === 'ENDEMIC' ? 'native' : status === 'INTRODUCED' ? 'introduced' : 'uncertain';

/** Countries where the species occurs, with the places of its photos. */
export function WorldMap({ countries, images, name }: { countries: FishDetail['countries']; images: FishDetail['images']; name: string }) {
  const t = useTranslations('fish.habitat');
  const status = useTranslations('enums.occurrence');
  const locale = language(useLocale());
  const list = useFormatter().list;
  const groups = new Map(countries.map((country) => [country.id, groupOf(country.status)]));
  const used = new Set(groups.values());
  const points = images.flatMap((image) => {
    const point = image.latitude !== null && image.longitude !== null ? projection([image.longitude, image.latitude]) : null;
    return point ? [{ x: point[0], y: point[1], url: image.url }] : [];
  });
  const sorted = [...countries].sort((a, b) => a.names[locale].localeCompare(b.names[locale], locale));
  const isSmall = sorted.some((country) => !mapped.has(country.id));

  return (
    <figure>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={t('mapAlt', { name })} className="h-auto w-full">
        {shapes.map((shape) => (
          <path key={shape.id} d={shape.d} className={`stroke-ground ${groups.has(shape.id) ? GROUPS[groups.get(shape.id)!] : 'fill-foam'}`} strokeWidth="0.6" />
        ))}
        {/* Islands and territories too small for the map shapes are listed below. */}
        {points.map((point) => (
          <circle key={point.url} cx={point.x} cy={point.y} r="5.5" className="fill-chart-point stroke-ground" strokeWidth="1.5" />
        ))}
      </svg>
      <figcaption className="mt-3">
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem]">
          {(Object.keys(GROUPS) as (keyof typeof GROUPS)[])
            .filter((group) => used.has(group))
            .map((group) => (
              <li key={group} className="flex items-center gap-2">
                <span className={`size-3.5 rounded-[4px] ${GROUPS[group]}`} />
                {t(group)}
              </li>
            ))}
          {points.length > 0 && (
            <li className="flex items-center gap-2">
              <span className="size-3 rounded-full bg-chart-point" />
              {t('photoPoint')}
            </li>
          )}
        </ul>
        <details className="mt-3" open={countries.length <= 12 || isSmall && countries.length <= 20}>
          <summary className="font-medium text-accent">{t('countries', { count: countries.length })}</summary>
          <p className="mt-2 text-[0.95rem] leading-relaxed">
            {list(sorted.map((country) => country.names[locale] + (country.status === 'NATIVE' ? '' : ` (${status(country.status)})`)))}
          </p>
        </details>
      </figcaption>
    </figure>
  );
}
