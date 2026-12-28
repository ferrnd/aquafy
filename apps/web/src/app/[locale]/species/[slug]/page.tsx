import { notFound } from 'next/navigation';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { AquariumSheet } from '@/components/aquarium-sheet';
import { BodyScale } from '@/components/body-scale';
import { CopyLink } from '@/components/copy-link';
import { DepthGauge } from '@/components/depth-gauge';
import { Facts } from '@/components/facts';
import { FavoriteButton } from '@/components/favorite-button';
import { FishArt, tintOf } from '@/components/fish-art';
import { FishGrid } from '@/components/fish-card';
import { FishTexts } from '@/components/fish-texts';
import { FoodWebView } from '@/components/food-web';
import { Gallery, PhotoCredit } from '@/components/gallery';
import { WarningIcon } from '@/components/icons';
import { IucnBadge, StatusBadge } from '@/components/iucn-badge';
import { Photo } from '@/components/photo';
import { SectionNav } from '@/components/section-nav';
import { WorldMap } from '@/components/world-map';
import { Link } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import { apiOrNull, data, type FishCard, type FishDetail, type FoodWeb } from '@/lib/api';
import { describeSize, formatDepth, formatLength, formatRange, formatWeight, pictureKind } from '@/lib/measure';
import { pageMetadata, SITE_URL } from '@/lib/metadata';
import { commonName, displayName, language } from '@/lib/names';

type Props = { params: Promise<{ locale: AppLocale; slug: string }> };

const read = (slug: string, locale: AppLocale) => apiOrNull<FishDetail>(`/fish/slug/${encodeURIComponent(slug)}`, { locale });

/** Opening of the summary, cut at a word. */
const excerpt = (text: string) => (text.length <= 160 ? text : `${text.slice(0, text.lastIndexOf(' ', 157))}…`);

/** Rendered on the first visit, then cached. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  const fish = await read(slug, locale);
  if (!fish) return {};
  const t = await getTranslations({ locale, namespace: 'fish' });
  const name = commonName(fish, locale);
  const title = name ? `${name} (${fish.scientificName})` : fish.scientificName;
  const summary = fish.texts.find((text) => text.section === 'SUMMARY' && text.locale === language(locale));
  return pageMetadata({
    locale,
    path: `/species/${fish.slug}`,
    title,
    description: summary ? excerpt(summary.body) : t('metaDescription', { name: title }),
    image: fish.images[0]?.url,
  });
}

/** Labels as one list: only the first keeps its capital. */
const sentence = (labels: string[]) => labels.map((label, index) => (index ? label.toLowerCase() : label)).join(', ');

export default async function FishPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const fish = await read(slug, locale);
  if (!fish) notFound();
  const [t, card, e, format, web, related] = await Promise.all([
    getTranslations('fish'),
    getTranslations('card'),
    getTranslations('enums'),
    getFormatter(),
    data<FoodWeb>(`/fish/predators/${fish.id}`),
    data<FishCard[]>(`/fish/${fish.id}/related`),
  ]);
  const number = format.number;
  const name = displayName(fish, locale);
  const lang = language(locale);
  const { conservation, reproduction, taxonomy, diet } = fish;
  const photo = fish.images[0];
  const showPhoto = photo && !fish.cutout;
  const length = (cm: number | null) => cm && formatLength(cm, number);
  const lengthType = fish.lengthType && t.has(`body.lengthTypes.${fish.lengthType as 'TL'}`) ? t(`body.lengthTypes.${fish.lengthType as 'TL'}`) : null;
  const waters = fish.waters.length ? e(`water.${fish.waters.join('+') as 'FRESH'}`) : null;
  const years = (value: number | null) => value && t('body.years', { count: value });
  const month = (value: number) => format.dateTime(new Date(Date.UTC(2024, value - 1, 15)), { month: 'long', timeZone: 'UTC' });
  const names = (list: string[]) => list.length > 0 && (
    <>
      {list.slice(0, 8).join(', ')}
      {list.length > 8 && ` ${t('identity.more', { count: list.length - 8 })}`}
    </>
  );
  const linkedFamily = (
    <Link href={`/families/${taxonomy.family.toLowerCase()}`} className="text-link">
      {taxonomy.family}
    </Link>
  );
  const lived = fish.lived && t(fish.lived.fromMa === fish.lived.toMa ? 'identity.livedOnce' : 'identity.livedText', { from: number(fish.lived.fromMa), to: number(fish.lived.toMa) });
  // Tanks hold fishes, and the Red List starts long after these animals died out.
  const picture = pictureKind(fish);
  const hidden = [...(fish.group !== 'FISH' || lived ? ['aquarium'] : []), ...(lived ? ['conservation'] : [])];
  const highlights = (
    [
      [t('identity.lived'), lived],
      fish.typicalLength?.basis === 'COMMON' ? [t('body.commonLength'), length(fish.typicalLength.cm)] : [t('body.maxLength'), length(fish.maxLengthCm)],
      [t('body.weight'), fish.maxWeightG && formatWeight(fish.maxWeightG, number)],
      [t('habitat.depth'), fish.depthM.max && formatDepth(fish.depthM.max, number)],
      [t('body.longevityWild'), years(fish.longevityWildY)],
      [t('habitat.climate'), fish.climate && e(`climate.${fish.climate}`)],
      [t('diet.category'), diet.category && e(`diet.${diet.category}`)],
      [t('habitat.zone'), fish.zone && e(`zone.${fish.zone}`)],
    ] as const
  )
    .filter(([, value]) => value)
    .slice(0, 4);
  const sections = (
    ['overview', 'gallery', 'identity', 'body', 'habitat', 'diet', 'reproduction', 'conservation', 'aquarium', 'sources', 'related'] as const
  )
    .filter((id) => !hidden.includes(id))
    .map((id) => ({ id, label: t(`sections.${id}`) }));

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(fish, locale, name) }} />
      <header className="px-[clamp(0.5rem,2.5vw,2rem)] pt-3">
        <div className={`tint panel mx-auto grid max-w-[86rem] overflow-hidden [--glow:70%_45%] ${showPhoto ? 'lg:grid-cols-2' : 'lg:grid-cols-[1fr_1.25fr]'}`} style={tintOf(fish)}>
          <div className="flex flex-col justify-end p-6 sm:p-9 lg:min-h-[38rem] lg:p-12">
            <p className="mb-auto pb-6 font-semibold tabular-nums">
              <span className="sr-only">{t('code')} </span>
              {fish.code}
            </p>
            <h1 className="giant text-[clamp(2.5rem,5.4vw,5rem)] wrap-anywhere hyphens-auto">{commonName(fish, locale) ?? <em>{fish.scientificName}</em>}</h1>
            {commonName(fish, locale) && <p className="binomial mt-4 text-2xl">{fish.scientificName}</p>}
            <p className="mt-5 text-lg">
              {[waters, describeSize(fish, card, number)].filter(Boolean).join(', ')}
              <br />
              <Link href={`/families/${taxonomy.family.toLowerCase()}`} className="underline underline-offset-4">
                {[taxonomy.family, fish.family.names[lang]].filter(Boolean).join(', ')}
              </Link>
            </p>
            <div className="mt-5">
              <StatusBadge fish={fish} large />
            </div>
            <div className="mt-8 flex flex-wrap gap-2">
              <FavoriteButton id={fish.id} name={name} className="size-12" />
              <Link href={`/compare?ids=${fish.id}`} className="button-quiet">
                {t('addCompare')}
              </Link>
              <CopyLink />
            </div>
          </div>
          {showPhoto ? (
            <figure className="on-dark relative min-h-80 text-ink md:min-h-[30rem]">
              <Photo src={photo.url} alt={t('heroAlt', { name, author: photo.author })} fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
              <figcaption className="absolute inset-x-0 bottom-0 isolate p-5 pt-16">
                <div className="scrim" />
                <PhotoCredit image={photo} />
              </figcaption>
            </figure>
          ) : (
            <figure className="flex min-h-72 flex-col p-6 max-lg:order-first max-lg:pb-0 sm:p-9 lg:p-12 lg:pl-0">
              <div className="@container-size grid min-h-56 flex-1 grid-rows-[minmax(0,1fr)] place-items-center">
                <FishArt fish={fish} priority sizes="(min-width: 1024px) 720px, 90vw" className="drift max-h-[min(34rem,94cqh)]" />
              </div>
              {fish.cutout && (
                <figcaption className="max-lg:hidden">
                  {picture && <p className="text-right text-[0.9rem] font-semibold">{t(picture)}</p>}
                  <PhotoCredit image={fish.cutout} className="text-right" />
                </figcaption>
              )}
            </figure>
          )}
        </div>
      </header>

      <div className="wrap grid gap-x-14 pb-20 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <div className="max-lg:contents lg:pt-16">
          <SectionNav label={t('nav')} items={sections} />
        </div>
        <div className="min-w-0">
          {fish.notices.length > 0 && (
            <aside aria-labelledby="notices" className="panel mt-10 bg-danger-soft p-6 lg:mt-16">
              <h2 id="notices" className="flex items-center gap-2 text-xl">
                <WarningIcon className="text-danger" />
                {t('notices.title')}
              </h2>
              <ul className="mt-3 max-w-[68ch] list-disc space-y-2 pl-5">
                {fish.notices.map((notice) => (
                  <li key={notice}>{t(`notices.${notice}`, { appendix: conservation.citesAppendix ?? '' })}</li>
                ))}
              </ul>
            </aside>
          )}

          <Section id="overview" title={t('sections.overview')} bare>
            <FishTexts fish={fish} sections={['SUMMARY', 'BIOLOGY']} lead />
            <dl className="mt-10 grid grid-cols-2 gap-3 xl:grid-cols-4">
              {highlights.map(([label, value]) => (
                <div key={label} className="panel flex flex-col justify-between gap-6 bg-plate p-5">
                  <dt className="text-[0.95rem] text-muted">{label}</dt>
                  <dd className="title text-[clamp(1.35rem,2vw,1.75rem)]">{value}</dd>
                </div>
              ))}
            </dl>
          </Section>

          <Section id="gallery" title={t('sections.gallery')}>
            {fish.images.length > 0 ? <Gallery images={fish.images} name={name} /> : <p className="text-muted">{t('gallery.empty')}</p>}
          </Section>

          <Section id="identity" title={t('sections.identity')}>
            <Facts
              items={[
                [t('identity.commonNamesPt'), names(fish.commonNames.pt)],
                [t('identity.commonNamesEn'), names(fish.commonNames.en)],
                [t('identity.scientificName'), <span key="name" className="binomial">{fish.scientificName}</span>],
                [t('identity.authorship'), fish.authorship],
                [t('identity.group'), e(`group.${fish.group}`)],
                ...(lived ? [[t('identity.lived'), lived] as [string, string]] : []),
                [t('identity.class'), taxonomy.class],
                [t('identity.order'), taxonomy.order],
                [t('identity.family'), linkedFamily],
                ...(taxonomy.subfamily ? [[t('identity.subfamily'), taxonomy.subfamily] as [string, string]] : []),
                [t('identity.genus'), <span key="genus" className="binomial">{taxonomy.genus}</span>],
              ]}
            />
            {fish.synonyms.length > 0 && (
              <details className="mt-4">
                <summary className="font-medium text-accent">
                  {t('identity.synonyms')} ({number(fish.synonyms.length)})
                </summary>
                <ul className="mt-3 gap-x-10 text-[0.95rem] sm:columns-2">
                  {fish.synonyms.map((synonym) => (
                    <li key={synonym.name} className="py-0.5">
                      <span className="binomial text-base">{synonym.name}</span> {synonym.authorship}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </Section>

          <Section id="body" title={t('sections.body')}>
            <FishTexts fish={fish} sections={['APPEARANCE', 'SEXUAL_DIMORPHISM']} />
            <div className="my-8">
              <BodyScale fish={fish} />
            </div>
            <Facts
              items={[
                [t('body.shape'), fish.bodyShape && e(`bodyShape.${fish.bodyShape}`)],
                [t('body.maxLength'), fish.maxLengthCm && [length(fish.maxLengthCm), lengthType].filter(Boolean).join(', ')],
                [t('body.commonLength'), length(fish.commonLengthCm)],
                [t('body.weight'), fish.maxWeightG && formatWeight(fish.maxWeightG, number)],
                [t('body.longevityWild'), years(fish.longevityWildY)],
                [t('body.longevityCaptive'), years(fish.longevityCaptiveY)],
                [t('body.shapeDimorphism'), fish.shapeDimorphism && e(`dimorphism.${fish.shapeDimorphism}`)],
                [t('body.colourDimorphism'), fish.colourDimorphism && e(`dimorphism.${fish.colourDimorphism}`)],
                [t('body.danger'), fish.humanDanger && e(`danger.${fish.humanDanger}`)],
                [t('body.electric'), fish.electrogenic && e(`electrogenic.${fish.electrogenic}`)],
              ]}
            />
          </Section>

          <Section id="habitat" title={t('sections.habitat')}>
            <FishTexts fish={fish} sections={['DISTRIBUTION', 'ECOLOGY']} />
            {fish.countries.length > 0 && (
              <div className="mt-8">
                <h3 className="mb-3 text-xl">{t('habitat.map')}</h3>
                <WorldMap countries={fish.countries} images={fish.images} name={name} />
              </div>
            )}
            <div className={`mt-10 grid gap-10 ${fish.depthM.max === null ? '' : 'md:grid-cols-[1fr_18rem]'}`}>
              <div>
                <Facts
                  columns=""
                  items={[
                    [t('habitat.waters'), waters],
                    [t('habitat.zone'), fish.zone && e(`zone.${fish.zone}`)],
                    [t('habitat.climate'), fish.climate && e(`climate.${fish.climate}`)],
                    [t('habitat.migration'), fish.migration && e(`migration.${fish.migration}`)],
                    [t('habitat.temperature'), formatRange(fish.water.temperatureC, '°C', number)],
                    [t('habitat.ph'), formatRange(fish.water.ph, '', number)],
                    [t('habitat.hardness'), formatRange(fish.water.hardnessDh, '°dH', number)],
                    ...(fish.depthM.max === null ? [[t('habitat.depth'), null] as [string, null]] : []),
                  ]}
                />
                {fish.habitats.length > 0 && (
                  <>
                    <h3 className="mt-8 text-xl">{t('habitat.habitats')}</h3>
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {fish.habitats.map((habitat) => (
                        <li key={habitat.slug}>
                          <Link href={`/habitats/${habitat.slug}`} className="chip">
                            {habitat.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
              <DepthGauge depth={fish.depthM} common={fish.commonDepthM} />
            </div>
            {fish.waterBodies.length > 0 && (
              <details className="mt-8" open={fish.waterBodies.length <= 12}>
                <summary className="font-medium text-accent">
                  {t('habitat.waterBodies')} ({number(fish.waterBodies.length)})
                </summary>
                <p lang="en" className="mt-2 text-[0.95rem]">
                  {fish.waterBodies.map((body) => body.name).join(', ')}
                </p>
              </details>
            )}
          </Section>

          <Section id="diet" title={t('sections.diet')}>
            <FishTexts fish={fish} sections={['DIET']} />
            <div className="mt-6">
              <Facts
                items={[
                  [t('diet.category'), diet.category && e(`diet.${diet.category}`)],
                  [t('diet.strategy'), diet.strategy && e(`strategy.${diet.strategy}`)],
                  [t('diet.trophic'), diet.trophicLevel && t('diet.trophicText', { level: number(diet.trophicLevel, { maximumFractionDigits: 1 }) })],
                  [
                    t('diet.items'),
                    diet.items.length > 0 &&
                      sentence(diet.items.slice(0, 8).map((item) => (e.has(`food.${item.group as 'fishes'}`) ? e(`food.${item.group as 'fishes'}`) : item.group))),
                  ],
                ]}
              />
            </div>
            <FoodWebView web={web} fish={fish} />
          </Section>

          <Section id="reproduction" title={t('sections.reproduction')}>
            <FishTexts fish={fish} sections={['REPRODUCTION']} />
            <div className="mt-6">
              <Facts
                items={[
                  [t('reproduction.mode'), reproduction?.mode && e(`reproductiveMode.${reproduction.mode}`)],
                  [t('reproduction.fertilization'), reproduction?.fertilization && e(`fertilization.${reproduction.fertilization}`)],
                  [t('reproduction.mating'), reproduction?.matingSystem && e(`mating.${reproduction.matingSystem}`)],
                  [t('reproduction.guild'), reproduction?.guild && e(`guild.${reproduction.guild}`)],
                  [t('reproduction.care'), reproduction?.parentalCare && e(`care.${reproduction.parentalCare}`)],
                  [t('reproduction.season'), reproduction?.spawningMonths.length ? reproduction.spawningMonths.map(month).join(', ') : null],
                  [t('reproduction.eggs'), reproduction && formatRange(reproduction.fecundity, '', number)],
                  [t('reproduction.maturityLength'), reproduction && length(reproduction.maturityLengthCm)],
                  [t('reproduction.maturityAge'), reproduction && years(reproduction.maturityAgeY)],
                ]}
              />
            </div>
          </Section>

          {!hidden.includes('conservation') && (
          <Section id="conservation" title={t('sections.conservation')}>
            <div className="panel mb-6 bg-plate p-6">
              <h3 className="mb-3 text-base font-normal tracking-normal text-muted [font-stretch:100%]">{t('conservation.status')}</h3>
              <IucnBadge code={fish.iucn} large />
              {fish.iucn === 'NE' ? (
                <p className="mt-3">{t('conservation.notEvaluated')}</p>
              ) : (
                <p className="mt-3">
                  {conservation.assessedAt && `${t('conservation.assessed', { year: conservation.assessedAt.slice(0, 4) })}. `}
                  {conservation.assessmentUrl && (
                    <a href={conservation.assessmentUrl} rel="noreferrer" className="text-link">
                      {t('conservation.assessment')}
                    </a>
                  )}
                </p>
              )}
            </div>
            <FishTexts fish={fish} sections={['CONSERVATION']} />
            {conservation.threats.length > 0 && (
              <div className="mt-6">
                <h3 className="text-xl">{t('conservation.threats')}</h3>
                <ul className="mt-2 list-disc pl-5 text-lg">
                  {conservation.threats.map((threat) => (
                    <li key={threat.kind}>{e(`threat.${threat.kind}`)}</li>
                  ))}
                </ul>
                <p className="mt-2 text-[0.9rem] text-muted">
                  <a href={conservation.threats[0]!.sourceUrl} rel="noreferrer" className="underline underline-offset-2">
                    {t('conservation.threatsSource')}
                  </a>
                </p>
              </div>
            )}
            <div className="mt-6">
              <Facts
                items={[
                  [t('conservation.trend'), conservation.trend && e(`trend.${conservation.trend}`)],
                  ...(conservation.citesAppendix ? [[t('conservation.cites'), t('conservation.appendix', { value: conservation.citesAppendix })] as [string, string]] : []),
                  ...(conservation.cmsAppendix ? [[t('conservation.cms'), t('conservation.appendix', { value: conservation.cmsAppendix })] as [string, string]] : []),
                  [t('conservation.resilience'), conservation.resilience && e(`resilience.${conservation.resilience}`)],
                  [t('conservation.vulnerability'), conservation.fishingVulnerability && t('conservation.vulnerabilityText', { value: number(Math.round(conservation.fishingVulnerability)) })],
                  [t('conservation.fisheries'), fish.fisheries && e(`fisheries.${fish.fisheries}`)],
                  [t('conservation.game'), t(`conservation.${fish.gameFish ? 'yes' : 'no'}`)],
                ]}
              />
            </div>
          </Section>

          )}

          {!hidden.includes('aquarium') && (
            <Section id="aquarium" title={t('sections.aquarium')}>
              <AquariumSheet fish={fish} />
            </Section>
          )}

          <Section id="sources" title={t('sections.sources')}>
            <p className="text-lg">{t('sources.completeness', { value: fish.quality.completeness })}</p>
            <div aria-hidden="true" className="mt-2 h-2 max-w-md rounded-full bg-line">
              <div className="h-full rounded-full bg-accent" style={{ width: `${fish.quality.completeness}%` }} />
            </div>
            <div className="mt-6">
              <Facts
                items={[
                  [t('sources.confidence'), e(`confidence.${fish.quality.confidence}`)],
                  ...(fish.quality.missingFields.length
                    ? [[t('sources.missing'), fish.quality.missingFields.map((field) => t(`sources.fields.${field as 'size'}`)).join(', ')] as [string, string]]
                    : []),
                  [t('sources.databases'), <Databases key="databases" fish={fish} />],
                ]}
              />
            </div>
            {fish.quality.sourceUpdatedAt && (
              <p className="mt-3 text-[0.95rem] text-muted">
                {t('sources.updated', { date: format.dateTime(new Date(fish.quality.sourceUpdatedAt), { dateStyle: 'long', timeZone: 'UTC' }) })}
              </p>
            )}
            {fish.references.length > 0 && (
              <details className="mt-5">
                <summary className="font-medium text-accent">{t('sources.references', { count: fish.references.length })}</summary>
                <ol lang="en" className="mt-3 list-decimal space-y-2 pl-6 text-[0.95rem]">
                  {fish.references.map((reference) => (
                    <li key={reference.id}>
                      {reference.citation}
                      {reference.title && `. ${reference.title}`}
                      {reference.doi && (
                        <>
                          {' '}
                          <a href={`https://doi.org/${reference.doi}`} rel="noreferrer" className="text-link break-all">
                            {reference.doi}
                          </a>
                        </>
                      )}
                    </li>
                  ))}
                </ol>
              </details>
            )}
          </Section>

          {fish.legends.length > 0 && (
            <Section id="legends" title={t('sections.legends')}>
              <ul className="flex flex-wrap gap-2">
                {fish.legends.map((legend) => (
                  <li key={legend.slug}>
                    <Link href={`/legends/${legend.slug}`} className="chip">
                      {legend.names[lang]}
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {related.length > 0 && (
            <Section id="related" title={t('sections.related')}>
              <FishGrid fish={related.slice(0, 6)} columns="xs:grid-cols-2 md:grid-cols-3" />
            </Section>
          )}
        </div>
      </div>
    </article>
  );
}

function Section({ id, title, bare = false, children }: { id: string; title: string; bare?: boolean; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-28 pt-16 lg:scroll-mt-16 lg:pt-20">
      <h2 id={`${id}-title`} className={bare ? 'sr-only' : 'mb-8 text-[clamp(2rem,4vw,3.25rem)]'}>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Databases({ fish }: { fish: FishDetail }) {
  const { fishbase, sealifebase, gbif, inaturalist, worms, wikidata } = fish.externalIds;
  const links = [
    ['FishBase', fishbase && `https://www.fishbase.org/summary/${fishbase}`],
    ['SeaLifeBase', sealifebase && `https://www.sealifebase.org/summary/${sealifebase}`],
    ['GBIF', gbif && `https://www.gbif.org/species/${gbif}`],
    ['iNaturalist', inaturalist && `https://www.inaturalist.org/taxa/${inaturalist}`],
    ['WoRMS', worms && `https://www.marinespecies.org/aphia.php?p=taxdetails&id=${worms}`],
    ['Wikidata', wikidata && `https://www.wikidata.org/wiki/${wikidata}`],
  ].filter((link): link is [string, string] => Boolean(link[1]));
  return (
    <span className="flex flex-wrap gap-x-4">
      {links.map(([label, href]) => (
        <a key={label} href={href} rel="noreferrer" className="text-link">
          {label}
        </a>
      ))}
    </span>
  );
}

function jsonLd(fish: FishDetail, locale: AppLocale, name: string) {
  const taxon = {
    '@context': 'https://schema.org',
    '@type': 'Taxon',
    name: fish.scientificName,
    alternateName: [...new Set([name, ...fish.commonNames[language(locale)]])].slice(0, 10),
    taxonRank: 'species',
    parentTaxon: { '@type': 'Taxon', name: fish.taxonomy.genus, taxonRank: 'genus' },
    url: `${SITE_URL}/${locale}/species/${fish.slug}`,
    image: fish.images[0]?.url,
    sameAs: [
      fish.externalIds.fishbase && `https://www.fishbase.org/summary/${fish.externalIds.fishbase}`,
      fish.externalIds.sealifebase && `https://www.sealifebase.org/summary/${fish.externalIds.sealifebase}`,
      fish.externalIds.wikidata && `https://www.wikidata.org/wiki/${fish.externalIds.wikidata}`,
    ].filter(Boolean),
  };
  // Escaped so that no text from the database can close the script element.
  return JSON.stringify(taxon).replaceAll('<', '\\u003c');
}
