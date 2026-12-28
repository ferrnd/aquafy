import Image from 'next/image';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { DepthDescent } from '@/components/depth-descent';
import { FishArt, tintOf } from '@/components/fish-art';
import { FishGrid } from '@/components/fish-card';
import { HabitatTile } from '@/components/habitat-tile';
import { ArrowIcon } from '@/components/icons';
import { IucnBadge } from '@/components/iucn-badge';
import { LegendGrid } from '@/components/legend-tile';
import { OpenWater } from '@/components/open-water';
import { SearchBox } from '@/components/search-box';
import { SectionHeading } from '@/components/section';
import { Link } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import { api, data, type FishCard, type Habitat, type Legend, type Page, type Statistics } from '@/lib/api';
import { describeSize } from '@/lib/measure';
import { pageMetadata } from '@/lib/metadata';
import { commonName } from '@/lib/names';

type Props = { params: Promise<{ locale: AppLocale }> };

/** Rendered on the first visit, then cached, so the build does not need the API. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return { ...pageMetadata({ locale, path: '', title: t('title'), description: t('description') }), title: { absolute: t('title') } };
}

const HOME_HABITATS = ['reefs', 'rivers-and-streams', 'open-ocean', 'swamps-and-floodplains', 'mangroves', 'deep-sea'];
/** The animal that stands for each group. */
const GROUPS = [
  ['MAMMAL', 'balaenoptera-musculus'],
  ['REPTILE', 'chelonia-mydas'],
  ['JELLYFISH', 'cyanea-capillata'],
  ['MOLLUSC', 'octopus-vulgaris'],
  ['CRUSTACEAN', 'homarus-gammarus'],
  ['ECHINODERM', 'asterias-rubens'],
] as const;
const HOME_LEGENDS = ['kraken', 'iara', 'leviathan', 'loch-ness-monster'];
const WATERS = [
  ['FRESH', 'rivers-and-streams'],
  ['BRACKISH', 'estuaries'],
  ['SALT', 'coastal-seas'],
] as const;

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, group, water, card, zone, format] = await Promise.all([
    getTranslations('home'),
    getTranslations('enums.group'),
    getTranslations('enums.water'),
    getTranslations('card'),
    getTranslations('enums.zone'),
    getFormatter(),
  ]);
  const list = async (query: string) => (await api<Page<FishCard>>(`/fish?${query}`, { locale })).data;
  const [statistics, habitats, legends, prehistoric, groups, today, featured, brazilian, threatened, recent, popular] = await Promise.all([
    data<Statistics>('/statistics'),
    data<Habitat[]>('/habitats', { locale }),
    data<Legend[]>('/legends', { locale }),
    list('extinct=true&withCutout=true&perPage=4'),
    Promise.all(GROUPS.map(([, slug]) => data<FishCard>(`/fish/slug/${slug}`, { locale }))),
    data<FishCard>('/fish/today', { locale }),
    list('featured=true&withCutout=true&perPage=8'),
    list('country=BR&native=true&water=FRESH&withCutout=true&perPage=4'),
    list('iucn=CR&withCutout=true&perPage=4'),
    list('sort=recent&perPage=6'),
    list('withCutout=true&perPage=6'),
  ]);
  const { totals } = statistics;
  const countOf = new Map([...statistics.water, ...statistics.groups].map((row) => [row.key, row.count]));
  const todayName = commonName(today, locale);

  return (
    <>
      <OpenWater locale={locale}>
        <h1 className="giant max-w-6xl">{t('title')}</h1>
        <div className="mt-7 grid items-end gap-6 lg:grid-cols-[1fr_1.1fr] lg:pr-20">
          <p className="max-w-xl text-lg font-medium md:text-xl">{t('lead', { count: totals.species })}</p>
          <SearchBox id="home-search" />
        </div>
      </OpenWater>

      <section className="wrap grid gap-4 py-16 md:grid-cols-2 md:py-24 lg:grid-cols-[1.5fr_1fr_1fr] lg:grid-rows-2">
        <article className="tint panel group relative flex min-h-[30rem] flex-col overflow-hidden p-7 md:col-span-2 md:p-10 lg:col-span-1 lg:row-span-2" style={tintOf(today)}>
          <h2 className="font-sans text-base leading-normal font-semibold tracking-normal [font-stretch:100%]">{t('today')}</h2>
          <div className="grid min-h-48 flex-1 grid-rows-[minmax(0,1fr)] place-items-center py-8">
            <FishArt fish={today} sizes="(min-width: 1024px) 640px, 90vw" className="max-h-80 transition-transform duration-700 ease-glide group-hover:-translate-x-4 group-hover:-rotate-2" />
          </div>
          <p className="title text-[clamp(2.25rem,4.4vw,4rem)] text-balance">
            <Link href={`/species/${today.slug}`} className="after:absolute after:inset-0">
              {todayName ?? <em>{today.scientificName}</em>}
            </Link>
          </p>
          <p className="mt-3 text-lg">
            {todayName && <span className="binomial">{today.scientificName}. </span>}
            {[
              today.waters.length ? water(today.waters.join('+') as 'FRESH') : null,
              today.zone && zone(today.zone).toLowerCase(),
              describeSize(today, card, format.number),
            ]
              .filter(Boolean)
              .join(', ')}
          </p>
          <div className="mt-4">
            <IucnBadge code={today.iucn} />
          </div>
        </article>
        <LearnTile href="/quiz" name="quiz" text={t('learnQuiz')} className="on-light bg-signal" />
        <LearnTile href="/compare" name="compare" text={t('learnCompare')} className="on-dark bg-cobalt" />
        <LearnTile href="/aquarium" name="aquarium" text={t('learnAquarium')} className="on-dark bg-night md:col-span-2" photo />
      </section>

      <section className="wrap pb-16 md:pb-24">
        <SectionHeading title={t('featured')} text={t('featuredText')} action={<Link href="/species" className="button-quiet">{t('seeAll')}</Link>} />
        <FishGrid fish={featured} shelf />
      </section>

      <section className="wrap pb-16 md:pb-24">
        <SectionHeading title={t('groups')} text={t('groupsText')} />
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {GROUPS.map(([key], index) => (
            <li key={key} className="rise tint panel group relative flex min-h-56 flex-col justify-between overflow-hidden p-4 sm:min-h-72 sm:p-6" style={tintOf(groups[index]!)}>
              <div className="@container-size grid min-h-28 flex-1 grid-rows-[minmax(0,1fr)] place-items-center">
                <FishArt fish={groups[index]!} sizes="(min-width: 1024px) 400px, 45vw" decorative className="max-h-full transition-transform duration-700 ease-glide group-hover:-translate-x-2 group-hover:-rotate-2" />
              </div>
              <div className="pt-4">
                <h3 className="text-xl leading-tight sm:text-3xl">
                  <Link href={`/species?group=${key}`} className="after:absolute after:inset-0">
                    {group(key)}
                  </Link>
                </h3>
                <p className="mt-1">{card('species', { count: countOf.get(key) ?? 0 })}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap pb-16 md:pb-24">
        <SectionHeading
          title={t('extinct')}
          text={t('extinctText', { count: totals.prehistoric })}
          action={<Link href="/species?extinct=true" className="button-quiet">{t('extinctLink')}</Link>}
        />
        <FishGrid fish={prehistoric} shelf />
      </section>

      <section className="wrap pb-16 md:pb-24">
        <SectionHeading title={t('legends')} text={t('legendsText')} action={<Link href="/legends" className="button-quiet">{t('legendsLink')}</Link>} />
        <LegendGrid legends={HOME_LEGENDS.flatMap((slug) => legends.filter((legend) => legend.slug === slug))} shelf />
      </section>

      <section className="wrap pb-16 md:pb-24">
        <SectionHeading title={t('waters')} text={t('watersText')} />
        <ul className="shutters max-md:flex-col">
          {WATERS.map(([key, photo]) => (
            <li key={key} className="on-dark panel relative isolate flex min-h-52 items-end overflow-hidden bg-night p-6 text-ink md:min-h-[30rem]">
              <Image src={`/habitats/${photo}.jpg`} alt="" fill sizes="(min-width: 768px) 60vw, 100vw" className="-z-20 object-cover" />
              <div className="scrim" />
              <Link href={`/species?water=${key}`} className="after:absolute after:inset-0">
                <span className="title block text-3xl lg:text-4xl">{water(key)}</span>
                <span className="mt-1 block">{card('species', { count: countOf.get(key) ?? 0 })}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap pb-16 md:pb-24">
        <SectionHeading title={t('habitats')} action={<Link href="/habitats" className="button-quiet">{t('allHabitats')}</Link>} />
        <ul className="shelf grid gap-4 xs:grid-cols-2 lg:grid-cols-4">
          {HOME_HABITATS.flatMap((slug) => habitats.filter((habitat) => habitat.slug === slug)).map((habitat, index) => (
            <li key={habitat.slug} className={`rise ${index === 0 || index === 5 ? 'lg:col-span-2' : ''}`}>
              <HabitatTile habitat={habitat} />
            </li>
          ))}
        </ul>
      </section>

      <DepthDescent locale={locale} />

      <section className="wrap py-16 md:py-24">
        <SectionHeading
          title={t('brazil')}
          text={t('brazilText', { count: totals.brazilian, endemic: totals.brazilianEndemic })}
          action={<Link href="/species?country=BR&native=true" className="button-quiet">{t('brazilLink')}</Link>}
        />
        <FishGrid fish={brazilian} shelf />
      </section>

      <section className="wrap pb-16 md:pb-24">
        <SectionHeading
          title={t('conservation', { count: totals.threatened })}
          text={t('conservationText')}
          action={<Link href="/conservation" className="button-quiet">{t('conservationLink')}</Link>}
        />
        <h3 className="mb-6 text-2xl">{t('threatened')}</h3>
        <FishGrid fish={threatened} heading="h4" shelf />
      </section>

      <section className="wrap grid grid-cols-1 gap-4 pb-16 md:pb-24 lg:grid-cols-2">
        <FishList title={t('popular')} fish={popular} locale={locale} />
        <FishList title={t('recent')} fish={recent} locale={locale} action={<Link href="/species?sort=recent" className="text-link">{t('seeAll')}</Link>} />
      </section>
    </>
  );
}

function FishList({ title, fish, locale, action }: { title: string; fish: FishCard[]; locale: AppLocale; action?: ReactNode }) {
  return (
    <div className="panel bg-plate p-6 md:p-8">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6">
        <h2 className="text-3xl">{title}</h2>
        {action}
      </div>
      <ol>
        {fish.map((item) => (
          <li key={item.id} className="relative -mx-3 flex items-center gap-4 rounded-2xl px-3 py-2 transition-colors hover:bg-foam">
            <span className="tint grid h-14 w-24 shrink-0 place-items-center rounded-2xl p-2" style={tintOf(item)}>
              <FishArt fish={item} sizes="96px" decorative className="max-h-10" />
            </span>
            <span className="min-w-0">
              <Link href={`/species/${item.slug}`} className="font-semibold after:absolute after:inset-0">
                {commonName(item, locale) ?? <em>{item.scientificName}</em>}
              </Link>
              <span className="block text-[0.95rem] text-muted">{commonName(item, locale) ? <span className="binomial">{item.scientificName}</span> : item.family.name}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

async function LearnTile({ href, name, text, className, photo = false }: { href: string; name: 'quiz' | 'compare' | 'aquarium'; text: string; className: string; photo?: boolean }) {
  const nav = await getTranslations('nav');
  return (
    <article className={`panel group relative isolate flex min-h-60 flex-col justify-between gap-10 overflow-hidden p-7 text-ink ${className}`}>
      {photo && (
        <>
          <Image src="/hero/aquarium.jpg" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="-z-20 object-cover transition-transform duration-700 ease-glide group-hover:scale-105" />
          <div className="scrim" />
        </>
      )}
      <ArrowIcon className="ml-auto transition-transform duration-300 ease-glide group-hover:translate-x-1.5" width="32" height="32" />
      <div>
        <h2 className="text-3xl md:text-4xl">
          <Link href={href} className="after:absolute after:inset-0">
            {nav(name)}
          </Link>
        </h2>
        <p className="mt-2 max-w-md leading-snug">{text}</p>
      </div>
    </article>
  );
}
