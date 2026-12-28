import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import type { Habitat } from '@/lib/api';

export function HabitatTile({ habitat, heading: Heading = 'h3' }: { habitat: Habitat; heading?: 'h2' | 'h3' }) {
  const t = useTranslations('card');
  return (
    <article className="on-dark panel group relative isolate flex h-full min-h-60 items-end overflow-hidden bg-night p-6 text-ink md:min-h-80">
      <Image src={`/habitats/${habitat.slug}.jpg`} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="-z-20 object-cover transition-transform duration-700 ease-glide group-hover:scale-105" />
      <div className="scrim" />
      <div>
      <Heading className="text-2xl md:text-3xl">
        <Link href={`/habitats/${habitat.slug}`} className="after:absolute after:inset-0">
          {habitat.name}
        </Link>
      </Heading>
      <p className="mt-1">{t('species', { count: habitat.speciesCount })}</p>
      </div>
    </article>
  );
}
