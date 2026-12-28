import { redirect } from 'next/navigation';
import { data, type FishCard } from '@/lib/api';

/** Sends the visitor to a different species on every visit. */
export async function GET(_request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const fish = await data<FishCard>('/fish/random?withPhotos=true', { noStore: true });
  redirect(`/${locale}/species/${fish.slug}`);
}
