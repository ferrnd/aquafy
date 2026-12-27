import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

export type Fact = [label: string, value: ReactNode | null | undefined | false];

/** Known facts as a list, then one line that names what the sources do not say. */
export function Facts({ items, columns = 'sm:grid-cols-2' }: { items: Fact[]; columns?: string }) {
  const t = useTranslations('fish');
  const known = items.filter(([, value]) => value || value === 0);
  const missing = items.filter(([, value]) => !value && value !== 0).map(([label]) => label.toLowerCase());
  return (
    <>
      {known.length > 0 && (
        <dl className={`grid gap-x-10 ${columns}`}>
          {known.map(([label, value]) => (
            <div key={label} className="border-t border-line py-3">
              <dt className="text-[0.95rem] text-muted">{label}</dt>
              <dd className="text-lg leading-snug">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {missing.length > 0 && <p className="mt-3 text-[0.95rem] text-muted">{t('missing', { fields: missing.join(', ') })}</p>}
    </>
  );
}
