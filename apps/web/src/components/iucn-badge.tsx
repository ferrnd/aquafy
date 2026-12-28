import { useFormatter, useTranslations } from 'next-intl';
import type { FishCard } from '@/lib/client-api';

// Colours follow the IUCN Red List categories, darkened where white text needs it.
export const IUCN_COLOURS: Record<FishCard['iucn'], string> = {
  EX: '#000000',
  EW: '#542344',
  CR: '#c8202a',
  EN: '#b4490f',
  VU: '#8a6400',
  NT: '#5c6f12',
  LC: '#1d6f4c',
  DD: '#4b5a63',
  NE: '#66757d',
};

/** The Red List covers species that lived with people. Older ones show when they died out. */
export function StatusBadge({ fish, large }: { fish: Pick<FishCard, 'iucn' | 'lived'>; large?: boolean }) {
  const t = useTranslations('card');
  const format = useFormatter();
  if (!fish.lived) return <IucnBadge code={fish.iucn} large={large} />;
  return (
    <span className={`inline-flex items-center gap-2 ${large ? 'text-lg font-medium' : 'text-[0.9rem]'}`}>
      <svg viewBox="0 0 28 28" aria-hidden="true" className={`shrink-0 ${large ? 'size-11' : 'size-7'}`}>
        <circle cx="14" cy="14" r="14" fill="#5a3a12" />
        {/* The spiral of an ammonite. */}
        <path d="M14 14.500a1.700 1.700 0 1 1 1.700-1.900 4 4 0 1 1-4.500-3.800 6.300 6.300 0 1 1-3.600 7.600 8.600 8.600 0 0 0 9.900 5.300" fill="none" stroke="#fff" strokeWidth="1.900" strokeLinecap="round" />
      </svg>
      {t('extinct', { value: format.number(fish.lived.toMa) })}
    </span>
  );
}

export function IucnBadge({ code, large = false }: { code: FishCard['iucn']; large?: boolean }) {
  const t = useTranslations('enums.iucn');
  return (
    <span className={`inline-flex items-center gap-2 ${large ? 'text-lg font-medium' : 'text-[0.9rem]'}`}>
      <span
        aria-hidden="true"
        className={`hairline grid shrink-0 place-items-center rounded-full font-semibold text-white ${large ? 'size-11 text-base' : 'size-7 text-[0.72rem]'}`}
        style={{ backgroundColor: IUCN_COLOURS[code] }}
      >
        {code}
      </span>
      {t(code)}
    </span>
  );
}
