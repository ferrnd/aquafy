import { notFound } from 'next/navigation';

/** Unknown addresses end in the localized not-found page instead of the default one. */
export default function UnknownPage() {
  notFound();
}
