import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { PageHeader } from '@/components/section';
import type { AppLocale } from '@/i18n/routing';
import { data, type DataSource, type Habitat } from '@/lib/api';
import { pageMetadata, REPOSITORY } from '@/lib/metadata';
import { SITE_PHOTOS } from '@/lib/site-photos';

type Props = { params: Promise<{ locale: AppLocale }> };

const HOW = ['taxonomy', 'photos', 'cutouts', 'texts', 'extinct', 'legends', 'aquarium', 'prices'] as const;
const LIMITS = ['threats', 'prices', 'photos'] as const;

/** Rendered on the first visit, then cached, so the build does not need the API. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'about' });
  return pageMetadata({ locale, path: '/about', title: t('title'), description: t('description') });
}

export default async function AboutPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, nav, format, sources, habitats] = await Promise.all([
    getTranslations('about'),
    getTranslations('nav'),
    getFormatter(),
    data<DataSource[]>('/sources'),
    data<Habitat[]>('/habitats', { locale }),
  ]);
  const place = (key: string) =>
    key === 'hero/aquarium' ? nav('aquarium') : (habitats.find((habitat) => key === `habitats/${habitat.slug}`)?.name ?? t('homePhoto'));
  const link = (href: string | null, text: string) =>
    href ? (
      <a href={href} rel="noreferrer" className="text-link inline-block py-0.5">
        {text}
      </a>
    ) : (
      text
    );
  return (
    <>
      <PageHeader title={t('title')} lead={t('lead')} />
      <div className="wrap space-y-16 pb-24">
        <section aria-labelledby="sources">
          <h2 id="sources" className="text-3xl md:text-4xl">
            {t('sources')}
          </h2>
          <div className="mt-5 overflow-x-auto" tabIndex={0} role="region" aria-labelledby="sources">
            <table className="w-full min-w-[38rem] text-left">
              <thead className="text-muted">
                <tr>
                  {(['source', 'version', 'retrieved', 'license'] as const).map((key) => (
                    <th key={key} scope="col" className="pr-4 pb-2 font-normal">
                      {t(key)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sources.map((source) => (
                  <tr key={source.id} className="border-t border-line">
                    <td className="py-3 pr-4 text-lg">{link(source.url, source.name)}</td>
                    <td className="py-3 pr-4">{source.version}</td>
                    <td className="py-3 pr-4">{format.dateTime(new Date(source.retrievedAt), { dateStyle: 'medium', timeZone: 'UTC' })}</td>
                    <td className="py-3">{link(source.licenseUrl, source.license === 'Per photo' ? t('perPhoto') : source.license)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section>
          <h2 className="text-3xl md:text-4xl">{t('how')}</h2>
          <ul className="mt-6 grid gap-3 text-lg md:grid-cols-2">
            {HOW.map((key) => (
              <li key={key} className="panel bg-plate p-6">
                {t(`howItems.${key}`)}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="text-3xl md:text-4xl">{t('limits')}</h2>
          <ul className="mt-4 max-w-[68ch] list-disc space-y-3 pl-5 text-lg">
            {LIMITS.map((key) => (
              <li key={key}>{t(`limitsItems.${key}`)}</li>
            ))}
          </ul>
        </section>
        <section className="panel bg-plate p-7 md:p-12">
          <h2 className="text-3xl md:text-4xl">{t('contribute')}</h2>
          <p className="mt-3 max-w-[60ch] text-lg">{t('contributeText')}</p>
          <a href={`${REPOSITORY}/issues/new/choose`} className="button mt-5">
            {t('contributeLink')}
          </a>
        </section>
        <section>
          <h2 className="text-2xl">{t('photoCredits')}</h2>
          <ul className="mt-4 gap-x-14 text-[0.95rem] md:columns-2">
            {Object.entries(SITE_PHOTOS).map(([key, photo]) => (
              <li key={key} className="break-inside-avoid py-1">
                {place(key)}: {link(photo.sourceUrl, photo.author)}, {link(photo.licenseUrl, photo.license)}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
