import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { FilterForm } from '@/components/filter-form';
import { FishGrid } from '@/components/fish-card';
import { CloseIcon, SearchIcon } from '@/components/icons';
import { Pagination } from '@/components/pagination';
import { Link, redirect } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import { api, ApiFailure, data, type Country, type FishCard, type Habitat, type Page } from '@/lib/api';
import { allFamilies } from '@/lib/families';
import { catalogueQuery, FILTERS, SORTS, without, type Filter } from '@/lib/filters';
import { pageMetadata } from '@/lib/metadata';
import { language } from '@/lib/names';
import en from '../../../../messages/en.json';

type Props = { params: Promise<{ locale: AppLocale }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const ENUMS = ['group', 'water', 'continent', 'iucn', 'climate', 'diet', 'suitability', 'difficulty'] as const;
type EnumFilter = (typeof ENUMS)[number];
const WATERS = ['FRESH', 'BRACKISH', 'SALT'] as const;
const FLAGS = ['extinct', 'native', 'threatened', 'endemic', 'withCutout', 'withPhotos'] as const;
const isEnum = (key: string): key is EnumFilter => (ENUMS as readonly string[]).includes(key);
const isFlag = (key: string): key is (typeof FLAGS)[number] => (FLAGS as readonly string[]).includes(key);

export async function generateMetadata({ params, searchParams }: Props) {
  const { locale } = await params;
  const query = catalogueQuery(await searchParams);
  const t = await getTranslations({ locale, namespace: 'catalogue' });
  const q = query.get('q');
  return pageMetadata({
    locale,
    path: '/species',
    title: q ? t('titleFor', { query: q }) : t('title'),
    description: t('description'),
    // Filtered lists repeat the catalogue, so search engines follow only the plain one.
    noIndex: query.size > 0,
  });
}

async function search(query: URLSearchParams, locale: AppLocale) {
  try {
    return await api<Page<FishCard>>(`/fish${query.size ? `?${query}` : ''}`, { locale, revalidate: 600 });
  } catch (error) {
    // A mistyped address, such as an unknown habitat code, starts over.
    if (error instanceof ApiFailure && error.status === 400) return redirect({ href: '/species', locale });
    throw error;
  }
}

export default async function CataloguePage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const query = catalogueQuery(await searchParams);
  const [t, enums, result, habitats, countries, families] = await Promise.all([
    getTranslations('catalogue'),
    getTranslations('enums'),
    search(query, locale),
    data<Habitat[]>('/habitats', { locale }),
    data<Country[]>('/countries'),
    allFamilies(locale),
  ]);
  const lang = language(locale);
  const sortedCountries = countries.toSorted((a, b) => a.names[lang].localeCompare(b.names[lang], lang));
  const values = (key: Filter) => query.get(key)?.split(',') ?? [];
  const options = (key: EnumFilter) => Object.keys(en.enums[key]).filter((value) => !value.includes('+'));
  const enumLabel = (key: EnumFilter, value: string) => (value in en.enums[key] ? enums(`${key}.${value}` as 'iucn.CR') : value);

  const describe = (key: Filter, value: string) => {
    if (isEnum(key)) return enumLabel(key, value);
    if (isFlag(key)) return t(key);
    if (key === 'habitat') return habitats.find((habitat) => habitat.slug === value)?.name ?? value;
    if (key === 'country') return countries.find((country) => country.iso2 === value.toUpperCase())?.names[lang] ?? value;
    if (key === 'q') return `“${value}”`;
    if (key === 'family') return value;
    if (key === 'minLength' || key === 'maxLength') return `${t('size')}: ${t(key === 'minLength' ? 'from' : 'to').toLowerCase()} ${value} cm`;
    if (key === 'minPrice' || key === 'maxPrice') return `R$: ${t(key === 'minPrice' ? 'from' : 'to').toLowerCase()} ${value}`;
    return `${t('volume')}: ${value}`;
  };
  const chips = FILTERS.flatMap((key) => (key === 'q' ? [query.get('q')].flatMap((value) => value ?? []) : values(key)).map((value) => ({ key, value, label: describe(key, value) })));
  const isActive = (...keys: Filter[]) => keys.some((key) => query.has(key));

  const select = (key: 'habitat' | 'country' | Exclude<EnumFilter, 'water' | 'group'>, items: { value: string; label: string }[]) => (
    <Field label={t(key)} id={`filter-${key}`}>
      <select id={`filter-${key}`} name={key} defaultValue={query.get(key) ?? ''} className="field">
        <option value="">{t('any')}</option>
        {items.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>
    </Field>
  );
  const enumSelect = (key: Exclude<EnumFilter, 'water' | 'group'>) => select(key, options(key).map((value) => ({ value, label: enumLabel(key, value) })));
  const flag = (key: (typeof FLAGS)[number]) => <Check name={key} value="true" label={t(key)} checked={query.has(key)} />;
  const range = (legend: string, from: Filter, to: Filter) => (
    <fieldset>
      <legend className="mb-1 font-medium">{legend}</legend>
      <div className="grid grid-cols-2 gap-2">
        {([['from', from], ['to', to]] as const).map(([label, key]) => (
          <label key={key} className="text-sm text-muted">
            {t(label)}
            <input type="number" name={key} min="0" step="any" inputMode="decimal" defaultValue={query.get(key) ?? ''} className="field mt-0.5 text-base" />
          </label>
        ))}
      </div>
    </fieldset>
  );
  const q = query.get('q');

  const fields = (
    <div className="space-y-6 pt-5 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:overscroll-contain lg:rounded-[2rem] lg:bg-plate lg:p-6">
      <fieldset>
        <legend className="mb-1 font-medium">{t('water')}</legend>
        {WATERS.map((value) => (
          <Check key={value} name="water" value={value} label={enumLabel('water', value)} checked={values('water').includes(value)} />
        ))}
      </fieldset>
      {select('habitat', habitats.map((habitat) => ({ value: habitat.slug, label: habitat.name })))}
      {select('country', sortedCountries.map((country) => ({ value: country.iso2, label: country.names[lang] })))}
      {flag('native')}
      {enumSelect('iucn')}
      <div>
        {flag('threatened')}
        {flag('endemic')}
        {flag('withCutout')}
        {flag('withPhotos')}
      </div>
      <Group title={t('aquariumGroup')} open={isActive('suitability', 'difficulty', 'maxVolume', 'minPrice', 'maxPrice')}>
        {enumSelect('suitability')}
        {enumSelect('difficulty')}
        <Field label={t('volume')} id="filter-volume">
          <input id="filter-volume" name="maxVolume" type="number" min="0" inputMode="numeric" defaultValue={query.get('maxVolume') ?? ''} className="field" />
        </Field>
        {range(t('price'), 'minPrice', 'maxPrice')}
      </Group>
      <Group title={t('more')} open={isActive('family', 'continent', 'climate', 'diet', 'minLength', 'maxLength')}>
        <Field label={t('family')} id="filter-family">
          <input id="filter-family" name="family" list="families" autoComplete="off" placeholder={t('familyHint')} defaultValue={query.get('family') ?? ''} className="field" />
          <datalist id="families">
            {families.map((family) => (
              <option key={family.name} value={family.name}>
                {family.names[lang] ?? ''}
              </option>
            ))}
          </datalist>
        </Field>
        {enumSelect('continent')}
        {enumSelect('climate')}
        {enumSelect('diet')}
        {range(`${t('size')} (cm)`, 'minLength', 'maxLength')}
      </Group>
      <button type="submit" className="button w-full">
        {t('apply')}
      </button>
    </div>
  );

  return (
    <div className="wrap pt-14 pb-24 md:pt-20">
      <h1 className="giant max-w-5xl">{q ? t('titleFor', { query: q }) : t('title')}</h1>
      <div className="relative mt-8">
        <label htmlFor="filter-q" className="sr-only">
          {t('text')}
        </label>
        <SearchIcon className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2 text-muted" />
        <input id="filter-q" name="q" form="filters" type="search" autoComplete="off" maxLength={100} placeholder={t('textHint')} defaultValue={q ?? ''} className="field min-h-14 rounded-full pl-13 text-lg" />
      </div>
      <fieldset className="mt-4 min-w-0">
        <legend className="sr-only">{t('group')}</legend>
        <div className="-mx-[clamp(1rem,3.5vw,3rem)] flex gap-2 overflow-x-auto px-[clamp(1rem,3.5vw,3rem)] py-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0">
          {['', ...options('group')].map((value) => (
            <Pill key={value} type="radio" name="group" value={value} checked={(query.get('group') ?? '') === value} label={value ? enumLabel('group', value) : t('allGroups')} />
          ))}
          <Pill type="checkbox" name="extinct" value="true" checked={query.has('extinct')} label={t('extinct')} />
          <Link href="/legends" className="chip shrink-0">
            {t('legends')}
          </Link>
        </div>
      </fieldset>
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-12">
        <FilterForm id="filters" label={t('filters')}>
          {fields}
        </FilterForm>
        <section aria-labelledby="count">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <p id="count" role="status" className="title text-2xl">
              {t('count', { count: result.meta.total })}
            </p>
            <label className="flex max-w-full items-center gap-3">
              <span className="shrink-0">{t('sort')}</span>
              <select name="sort" form="filters" defaultValue={query.get('sort') ?? 'popularity'} className="field w-auto min-w-0">
                {SORTS.map((sort) => (
                  <option key={sort} value={sort}>
                    {t(`sorts.${sort}`)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {chips.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {chips.map((chip) => {
                const next = without(query, chip.key, chip.key === 'q' ? undefined : chip.value);
                return (
                  <li key={chip.key + chip.value}>
                    <Link
                      href={`/species${next.size ? `?${next}` : ''}`}
                      scroll={false}
                      aria-label={t('remove', { name: chip.label })}
                      className="chip pr-3"
                    >
                      {chip.label}
                      <CloseIcon width="16" height="16" />
                    </Link>
                  </li>
                );
              })}
              <li>
                <Link href="/species" scroll={false} className="text-link flex min-h-11 items-center px-2">
                  {t('clear')}
                </Link>
              </li>
            </ul>
          )}
          {result.data.length > 0 ? (
            <div className="mt-8">
              <FishGrid fish={result.data} priority={4} heading="h2" columns="xs:grid-cols-2 md:grid-cols-3" />
            </div>
          ) : (
            <div className="mt-16 max-w-md">
              <h2 className="text-2xl">{t('empty')}</h2>
              <p className="mt-2 text-muted">{t('emptyText')}</p>
            </div>
          )}
          <Pagination page={result.meta.page} total={result.meta.totalPages} path="/species" query={query} />
        </section>
      </div>
    </div>
  );
}

function Field({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-medium">
        {label}
      </label>
      {children}
    </div>
  );
}

/** A chip that joins the filter form from outside it. */
function Pill({ label, checked, ...input }: { type: 'radio' | 'checkbox'; name: string; value: string; label: string; checked: boolean }) {
  return (
    <label className="chip relative shrink-0 cursor-pointer has-checked:bg-ink has-checked:text-ground has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
      <input {...input} form="filters" defaultChecked={checked} className="sr-only" />
      {label}
    </label>
  );
}

function Check({ name, value, label, checked }: { name: string; value: string; label: string; checked: boolean }) {
  return (
    <label className="flex min-h-9 cursor-pointer items-center gap-3">
      <input type="checkbox" name={name} value={value} defaultChecked={checked} className="size-5 accent-accent" />
      {label}
    </label>
  );
}

function Group({ title, open, children }: { title: string; open: boolean; children: ReactNode }) {
  return (
    <details open={open} className="border-t border-line pt-3">
      <summary className="min-h-9 py-1 title text-xl">{title}</summary>
      <div className="space-y-5 pt-3">{children}</div>
    </details>
  );
}
