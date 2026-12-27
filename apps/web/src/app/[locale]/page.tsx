import Image from 'next/image';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { DepthDescent } from '@/components/depth-descent';
import { FishArt } from '@/components/fish-art';
import { FishGrid } from '@/components/fish-card';
import { HabitatTile } from '@/components/habitat-tile';
import { IucnBadge } from '@/components/iucn-badge';
import { SearchBox } from '@/components/search-box';
import { SectionHeading } from '@/components/section';
import { Link } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import { api, data, type FishCard, type Habitat, type Page, type Statistics } from '@/lib/api';
import { formatLength } from '@/lib/measure';
import { pageMetadata } from '@/lib/metadata';
import { commonName } from '@/lib/names';
import { SITE_PHOTOS } from '@/lib/site-photos';

type Props = { params: Promise<{ locale: AppLocale }> };

/** Rendered on the first visit, then cached, so the build does not need the API. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return { ...pageMetadata({ locale, path: '', title: t('title'), description: t('description') }), title: { absolute: t('title') } };
}

const HOME_HABITATS = ['reefs', 'rivers-and-streams', 'open-ocean', 'swamps-and-floodplains', 'mangroves', 'deep-sea'];
const WATERS = [
  ['FRESH', 'rivers-and-streams'],
  ['BRACKISH', 'estuaries'],
  ['SALT', 'coastal-seas'],
] as const;

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, water, card, zone, format] = await Promise.all([
    getTranslations('home'),
    getTranslations('enums.water'),
    getTranslations('card'),
    getTranslations('enums.zone'),
    getFormatter(),
  ]);
  const list = async (query: string) => (await api<Page<FishCard>>(`/fish?${query}`, { locale })).data;
  const [statistics, habitats, today, featured, brazilian, threatened, recent, popular] = await Promise.all([
    data<Statistics>('/statistics'),
    data<Habitat[]>('/habitats', { locale }),
    data<FishCard>('/fish/today', { locale }),
    list('featured=true&withCutout=true&perPage=8'),
    list('country=BR&native=true&water=FRESH&withCutout=true&perPage=4'),
    list('iucn=CR&withCutout=true&perPage=4'),
    list('sort=recent&perPage=4'),
    list('withCutout=true&perPage=10'),
  ]);
  const hero = SITE_PHOTOS['hero/sharks-and-jacks']!;
  const { totals } = statistics;
  const countOf = new Map(statistics.water.map((row) => [row.key, row.count]));
  const todayName = commonName(today, locale);

  return (
    <>
      <section className="on-dark relative isolate flex min-h-[34rem] items-end bg-deep text-white lg:min-h-[44rem]">
        <Image src="/hero/sharks-and-jacks.jpg" alt={t('heroAlt')} fill priority sizes="100vw" className="-z-20 object-cover" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(3_18_28/0.92),rgb(3_18_28/0.62)_45%,rgb(3_18_28/0.12)_85%)]" />
        <div className="wrap pt-40 pb-10 lg:pb-14">
          <h1 className="max-w-4xl text-[clamp(2.6rem,6.5vw,5.25rem)] leading-[1.02]">{t('title')}</h1>
          <p className="mt-5 max-w-xl text-lg text-white/90 md:text-xl">{t('lead', { count: totals.species })}</p>
          <div className="mt-8 max-w-xl">
            <SearchBox id="home-search" />
          </div>
          <p className="mt-10 text-sm text-white/80">
            <a href={hero.sourceUrl} className="hover:underline">
              {t('photoBy', { author: hero.author, license: hero.license })}
            </a>
          </p>
        </div>
      </section>

      <section className="wrap grid items-center gap-10 py-16 md:py-24 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
        <div className="grid aspect-[16/10] min-h-0 grid-rows-[minmax(0,1fr)] place-items-center rounded-[3px] bg-plate p-8 md:p-14">
          <FishArt fish={today} sizes="(min-width: 1024px) 700px, 90vw" className="max-h-full" />
        </div>
        <div>
          <h2 className="font-sans text-base font-semibold tracking-normal text-teal">{t('today')}</h2>
          <p className="mt-2 font-serif text-4xl leading-tight font-medium text-balance md:text-5xl">{todayName ?? <em>{today.scientificName}</em>}</p>
          {todayName && <p className="binomial mt-1 text-xl text-muted">{today.scientificName}</p>}
          <p className="mt-5 text-lg">
            {[
              today.waters.length ? water(today.waters.join('+') as 'FRESH') : null,
              today.zone && zone(today.zone).toLowerCase(),
              today.maxLengthCm && card('upTo', { length: formatLength(today.maxLengthCm, format.number) }),
            ]
              .filter(Boolean)
              .join(', ')}
          </p>
          <div className="mt-4">
            <IucnBadge code={today.iucn} />
          </div>
          <Link href={`/fish/${today.slug}`} className="button mt-7">
            {t('readMore')}
          </Link>
        </div>
      </section>

      <section className="wrap pb-16 md:pb-24">
        <SectionHeading title={t('featured')} text={t('featuredText')} action={<Link href="/fish" className="text-link">{t('seeAll')}</Link>} />
        <FishGrid fish={featured} />
      </section>

      <section className="bg-foam py-16 md:py-24">
        <div className="wrap">
          <SectionHeading title={t('waters')} text={t('watersText')} />
          <ul className="grid gap-4 md:grid-cols-3">
            {WATERS.map(([key, photo]) => (
              <li key={key} className="on-dark group relative isolate flex min-h-56 items-end overflow-hidden rounded-[3px] bg-deep p-5 text-white md:min-h-96">
                <Image src={`/habitats/${photo}.jpg`} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="-z-20 object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(3_18_28/0.88),transparent_70%)]" />
                <Link href={`/fish?water=${key}`} className="after:absolute after:inset-0">
                  <span className="block font-serif text-3xl">{water(key)}</span>
                  <span className="mt-1 block text-white/90">{card('species', { count: countOf.get(key) ?? 0 })}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="wrap py-16 md:py-24">
        <SectionHeading title={t('habitats')} action={<Link href="/habitats" className="text-link">{t('allHabitats')}</Link>} />
        <ul className="grid gap-x-4 gap-y-8 xs:grid-cols-2 lg:grid-cols-3">
          {HOME_HABITATS.flatMap((slug) => habitats.filter((habitat) => habitat.slug === slug)).map((habitat) => (
            <li key={habitat.slug}>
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
          action={<Link href="/fish?country=BR&native=true" className="text-link">{t('brazilLink')}</Link>}
        />
        <FishGrid fish={brazilian} />
      </section>

      <section className="border-t border-line">
        <div className="wrap py-16 md:py-24">
          <SectionHeading
            title={t('conservation', { count: totals.threatened })}
            text={t('conservationText')}
            action={<Link href="/conservation" className="text-link">{t('conservationLink')}</Link>}
          />
          <h3 className="mb-6 text-2xl">{t('threatened')}</h3>
          <FishGrid fish={threatened} heading="h4" />
        </div>
      </section>

      <section className="bg-foam py-16 md:py-24">
        <div className="wrap grid gap-14 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <SectionHeading title={t('recent')} action={<Link href="/fish?sort=recent" className="text-link">{t('seeAll')}</Link>} />
            <ul className="divide-y divide-line border-y border-line">
              {recent.map((fish) => (
                <li key={fish.id} className="relative flex items-center gap-5 py-4 hover:bg-white">
                  <span className="grid h-16 w-28 shrink-0 place-items-center">
                    <FishArt fish={fish} sizes="112px" decorative className="max-h-16" />
                  </span>
                  <span className="min-w-0">
                    <Link href={`/fish/${fish.slug}`} className="font-serif text-xl after:absolute after:inset-0">
                      {commonName(fish, locale) ?? <em>{fish.scientificName}</em>}
                    </Link>
                    <span className="block text-muted">
                      {commonName(fish, locale) && <span className="binomial">{fish.scientificName}, </span>}
                      {fish.family.name}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <SectionHeading title={t('popular')} />
            <ol className="space-y-1">
              {popular.map((fish) => (
                <li key={fish.id} className="relative flex items-center gap-4 py-1.5 hover:bg-white">
                  <span className="grid h-9 w-16 shrink-0 place-items-center">
                    <FishArt fish={fish} sizes="64px" decorative className="max-h-9" />
                  </span>
                  <Link href={`/fish/${fish.slug}`} className="after:absolute after:inset-0">
                    {commonName(fish, locale) ?? fish.scientificName}
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="wrap py-16 md:py-24">
        <h2 className="text-3xl md:text-4xl">{t('learn')}</h2>
        <ul className="mt-8 grid gap-x-10 gap-y-6 md:grid-cols-3">
          {(
            [
              ['/quiz', 'quiz', 'learnQuiz'],
              ['/compare', 'compare', 'learnCompare'],
              ['/aquarium', 'aquarium', 'learnAquarium'],
            ] as const
          ).map(([href, name, text]) => (
            <LearnLink key={href} href={href} name={name} text={t(text)} />
          ))}
        </ul>
      </section>
    </>
  );
}

async function LearnLink({ href, name, text }: { href: string; name: 'quiz' | 'compare' | 'aquarium'; text: string }) {
  const nav = await getTranslations('nav');
  return (
    <li className="group relative border-t-2 border-deep pt-4">
      <Link href={href} className="font-serif text-2xl after:absolute after:inset-0 group-hover:text-teal">
        {nav(name)}
      </Link>
      <p className="mt-2 text-muted">{text}</p>
    </li>
  );
}
