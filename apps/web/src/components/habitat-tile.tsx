import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import type { Habitat } from '@/lib/api';

export function HabitatTile({ habitat, heading: Heading = 'h3' }: { habitat: Habitat; heading?: 'h2' | 'h3' }) {
  const t = useTranslations('card');
  return (
    <article className="group relative">
      <div className="relative aspect-[3/2] overflow-hidden rounded-[3px] bg-foam">
        <Image src={`/habitats/${habitat.slug}.jpg`} alt="" fill sizes="(min-width: 1024px) 400px, (min-width: 416px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
      </div>
      <Heading className="mt-3 text-2xl">
        <Link href={`/habitats/${habitat.slug}`} className="after:absolute after:inset-0 group-hover:text-teal">
          {habitat.name}
        </Link>
      </Heading>
      <p className="text-muted">{t('species', { count: habitat.speciesCount })}</p>
    </article>
  );
}
