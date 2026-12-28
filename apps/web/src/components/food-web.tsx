import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import type { FoodWeb } from '@/lib/api';
import type { FishCard } from '@/lib/client-api';
import { commonName, displayName } from '@/lib/names';
import { FishArt, tintOf } from './fish-art';

type FoodLink = FoodWeb['predators'][number];

/** Who eats the species, the species itself, and what it eats. */
export function FoodWebView({ web, fish }: { web: FoodWeb; fish: FishCard }) {
  const t = useTranslations('fish.diet');
  const locale = useLocale();
  if (!web.predators.length && !web.prey.length) return <p className="mt-6 text-muted">{t('noWeb')}</p>;
  return (
    <div className="mt-10 grid gap-8 md:grid-cols-[1fr_12rem_1fr] md:items-center">
      <Side title={t('predators')} links={web.predators} total={web.predatorsTotal} />
      <div className="tint panel p-5 text-center max-md:order-first" style={tintOf(fish)}>
        <FishArt fish={fish} sizes="180px" decorative className="mx-auto max-h-24" />
        <p className="mt-3 leading-snug font-semibold">{displayName(fish, locale)}</p>
      </div>
      <Side title={t('prey')} links={web.prey} total={web.preyTotal} />
    </div>
  );
}

function Side({ title, links, total }: { title: string; links: FoodLink[]; total: number }) {
  const t = useTranslations('fish');
  const groups = useTranslations('enums.predatorGroup');
  const locale = useLocale();
  const shown = links.slice(0, 7);
  return (
    <div>
      <h3 className="text-xl">{title}</h3>
      {shown.length === 0 && <p className="mt-2 text-muted">{t('none')}</p>}
      <ul className="mt-2">
        {shown.map((link) => (
          <li key={link.scientificName} className="relative flex min-h-12 items-center gap-3 border-t border-line py-1.5 leading-tight">
            {link.fish && (
              <span className="grid h-9 w-14 shrink-0 place-items-center">
                <FishArt fish={link.fish} sizes="56px" decorative className="max-h-9" />
              </span>
            )}
            <span>
              {link.fish ? (
                <Link href={`/species/${link.fish.slug}`} className="font-medium after:absolute after:inset-0 hover:text-accent">
                  {commonName(link.fish, locale) ?? <span className="binomial">{link.scientificName}</span>}
                </Link>
              ) : (
                <span className="binomial">{link.scientificName}</span>
              )}
              {!link.fish && link.group && groups.has(link.group as 'insects') && <span className="block text-[0.95rem] text-muted">{groups(link.group as 'insects')}</span>}
              {link.fish && commonName(link.fish, locale) && <span className="binomial block text-[0.95rem] text-muted">{link.scientificName}</span>}
            </span>
          </li>
        ))}
      </ul>
      {total > shown.length && <p className="mt-2 text-[0.95rem] text-muted">{t('diet.more', { count: total - shown.length })}</p>}
    </div>
  );
}
