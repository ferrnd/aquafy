import { useLocale, useTranslations } from 'next-intl';
import type { FishDetail } from '@/lib/client-api';
import { language } from '@/lib/names';

type Text = FishDetail['texts'][number];

/**
 * Texts of some sections with their source. English notes on a Portuguese page
 * are labelled, and fold away when there is a Portuguese text to read first.
 * Machine translations say so and keep the original one click away.
 */
export function FishTexts({ fish, sections, lead = false }: { fish: FishDetail; sections: Text['section'][]; lead?: boolean }) {
  const t = useTranslations('fish');
  const locale = language(useLocale());
  const texts = sections.flatMap((section) => fish.texts.filter((text) => text.section === section));
  const local = texts.filter((text) => text.locale === locale);
  const foreign = texts.filter((text) => text.locale !== locale);
  const credit = (text: Text) => {
    const source = t(`provenance.${text.original?.provenance ?? text.provenance}`);
    return (
      <p className="mt-2 text-[0.9rem] text-muted">
        {text.sourceUrl ? (
          <a href={text.sourceUrl} rel="noreferrer" className="underline underline-offset-2 hover:text-accent">
            {t(text.original ? 'translatedFrom' : 'textFrom', { source })}
          </a>
        ) : (
          t('textFrom', { source })
        )}
        {text.license && `, ${text.license}`}
        {text.provenance === 'EDITORIAL' && text.sourceUrl && `. ${t('basedOn', { host: new URL(text.sourceUrl).host.replace('www.', '') })}`}
      </p>
    );
  };
  if (!texts.length) return null;
  return (
    <div className="max-w-[68ch] space-y-5">
      {local.map((text, index) => (
        <div key={text.section + text.provenance}>
          <p className={`whitespace-pre-line ${lead && index === 0 ? 'text-xl leading-snug font-medium text-pretty md:text-[1.75rem]' : 'text-lg'}`}>{text.body}</p>
          {credit(text)}
          {text.original && (
            <details className="mt-1">
              <summary className="text-[0.9rem] font-medium text-accent">{t('showOriginal')}</summary>
              <p lang={text.original.locale} className="mt-2 whitespace-pre-line">
                {text.original.body}
              </p>
            </details>
          )}
        </div>
      ))}
      {foreign.map((text) => (
        <details key={text.section + text.provenance} open={!local.length}>
          <summary className="text-[0.95rem] font-medium text-accent">{t('englishNote', { source: t(`provenance.${text.provenance}`) })}</summary>
          <p lang="en" className="mt-2 text-lg whitespace-pre-line">
            {text.body}
          </p>
          {credit(text)}
        </details>
      ))}
    </div>
  );
}
