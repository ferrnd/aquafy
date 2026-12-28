import { useTranslations } from 'next-intl';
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
