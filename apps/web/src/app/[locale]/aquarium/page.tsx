import Image from 'next/image';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { FishGrid } from '@/components/fish-card';
import { SectionHeading } from '@/components/section';
import { SpeciesPicker } from '@/components/species-picker';
import { Link } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import { api, data, type Compatibility, type FishCard, type Page } from '@/lib/api';
import { formatRange } from '@/lib/measure';
import { pageMetadata } from '@/lib/metadata';
import { displayName } from '@/lib/names';
import { parseIds, selectedFish } from '@/lib/selection';
import { SITE_PHOTOS } from '@/lib/site-photos';

type Props = { params: Promise<{ locale: AppLocale }>; searchParams: Promise<{ ids?: string | string[]; volume?: string }> };

const SHELVES = [
  ['easy', 'easyText', 'suitability=SUITABLE&difficulty=EASY'],
  ['marine', 'marineText', 'water=SALT&suitability=SUITABLE,EXPERT_ONLY'],
  ['expert', 'expertText', 'suitability=EXPERT_ONLY'],
  ['avoid', 'avoidText', 'suitability=UNSUITABLE,PUBLIC_AQUARIUM'],
] as const;

const VERDICT_STYLES = {
  COMPATIBLE: 'border-teal bg-foam',
  CAUTION: 'border-[#c98a16] bg-[#fdf6e7]',
  INCOMPATIBLE: 'border-coral bg-[#fdf1ee]',
  INSUFFICIENT_DATA: 'border-[#8fa3ad] bg-plate',
};

export async function generateMetadata({ params, searchParams }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'aquarium' });
  return pageMetadata({ locale, path: '/aquarium', title: t('title'), description: t('description'), noIndex: Boolean((await searchParams).ids) });
}

export default async function AquariumPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const query = await searchParams;
  const [t, home] = await Promise.all([getTranslations('aquarium'), getTranslations('home')]);
  const volume = Number(query.volume) > 0 && Number(query.volume) <= 100_000 ? Number(query.volume) : null;
  const [chosen, ...shelves] = await Promise.all([
    selectedFish(parseIds(query.ids, 8), locale),
    ...SHELVES.map(([, , filter]) => api<Page<FishCard>>(`/fish?${filter}&withCutout=true&perPage=4`, { locale })),
  ]);
  const result =
    chosen.length > 1
      ? await data<Compatibility>(`/compatibility?ids=${chosen.map((fish) => fish.id).join(',')}${volume ? `&volume=${volume}` : ''}`, { locale })
      : null;
  const photo = SITE_PHOTOS['hero/aquarium']!;

  return (
    <>
      <section className="on-dark bg-abyss text-white">
        <div className="wrap grid items-center gap-8 py-12 md:grid-cols-[1.2fr_1fr] md:py-16">
          <div>
            <h1 className="text-4xl md:text-6xl">{t('title')}</h1>
            <p className="mt-4 max-w-xl text-lg text-white/90">{t('lead')}</p>
          </div>
          <figure>
            <Image src="/hero/aquarium.jpg" alt="" width={photo.width} height={photo.height} sizes="(min-width: 768px) 45vw, 100vw" priority className="max-h-80 w-full rounded-[3px] object-cover" />
            <figcaption className="mt-2 text-sm text-white/75">
              <a href={photo.sourceUrl} className="hover:underline">
                {home('photoBy', { author: photo.author, license: photo.license })}
              </a>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="wrap py-14 md:py-20" aria-labelledby="checker">
        <h2 id="checker" className="mb-6 text-3xl md:text-4xl">
          {t('checker')}
        </h2>
        <SpeciesPicker fish={chosen} max={8} label={t('pick')} />
        <form className="mt-5 flex max-w-md items-end gap-3">
          <input type="hidden" name="ids" value={chosen.map((fish) => fish.id).join(',')} />
          <label className="flex-1 font-medium">
            {t('volume')}
            <input name="volume" type="number" min="1" max="100000" inputMode="numeric" defaultValue={volume ?? ''} className="field mt-1" />
          </label>
          <button type="submit" className="button">
            {t('check')}
          </button>
        </form>
        {result && <Result result={result} locale={locale} />}
      </section>

      {SHELVES.map(([title, text, filter], index) => (
        <section key={title} className={index % 2 ? '' : 'bg-foam'}>
          <div className="wrap py-14 md:py-20">
            <SectionHeading
              title={t(title)}
              text={t(text)}
              action={
                <Link href={`/fish?${filter}`} className="text-link">
                  {t('more')}
                </Link>
              }
            />
            <FishGrid fish={shelves[index]!.data} />
          </div>
        </section>
      ))}
    </>
  );
}

const ORDER = ['CONFLICT', 'CAUTION', 'INFO', 'UNKNOWN'] as const;

async function Result({ result, locale }: { result: Compatibility; locale: AppLocale }) {
  const [t, f, format] = await Promise.all([getTranslations('aquarium'), getTranslations('fish.aquarium'), getFormatter()]);
  const names = new Map(result.species.map((fish) => [fish.id, displayName(fish, locale)]));
  const shared = (
    [
      [f('temperature'), result.shared.temperatureC, '°C'],
      [f('ph'), result.shared.ph, ''],
      [f('hardness'), result.shared.hardnessDh, '°dH'],
    ] as const
  ).flatMap(([label, range, unit]) => {
    const value = range && formatRange(range, unit, format.number);
    return value ? [{ label, value }] : [];
  });
  const sentence = (finding: Compatibility['findings'][number]) => {
    const values = { names: format.list(finding.species.map((id) => names.get(id)!)), minimum: finding.values.minimum ?? 0 };
    return finding.level === 'UNKNOWN' ? t(`unknownRules.${finding.rule as 'SIZE'}`, values) : t(`rules.${finding.rule}`, values);
  };
  // The species may get along and only the tank be wrong, which is a different answer.
  const onlyVolume = result.verdict === 'INCOMPATIBLE' && result.findings.every((finding) => finding.level !== 'CONFLICT' || finding.rule === 'VOLUME');
  return (
    <div role="status" className={`mt-10 border-l-4 p-6 md:p-8 ${VERDICT_STYLES[result.verdict]}`}>
      <p className="font-serif text-3xl font-medium">{t(`verdicts.${onlyVolume ? 'TANK_TOO_SMALL' : result.verdict}`)}</p>
      <dl className="mt-5 space-y-5">
        {ORDER.map((level) => {
          const findings = result.findings.filter((finding) => finding.level === level);
          return (
            findings.length > 0 && (
              <div key={level}>
                <dt className="font-semibold">{t(`levels.${level}`)}</dt>
                {[...new Set(findings.map(sentence))].map((text) => (
                  <dd key={text} className="mt-1 max-w-[68ch]">
                    {text}
                  </dd>
                ))}
              </div>
            )
          );
        })}
        {shared.length > 0 && (
          <div>
            <dt className="font-semibold">{t('shared')}</dt>
            <dd className="mt-1">{shared.map(({ label, value }) => `${label}: ${value}`).join(', ')}</dd>
          </div>
        )}
      </dl>
      {result.minVolumeL && <p className="mt-5">{t('minVolume', { value: result.minVolumeL })}</p>}
      <p className="mt-5 max-w-[68ch] text-[0.95rem] text-muted">{t('disclaimer')}</p>
    </div>
  );
}
