'use client';

import { useSearchParams } from 'next/navigation';
import { useLocale } from 'next-intl';
import { useEffect, useRef, useState, useTransition, type ReactNode } from 'react';
import { useRouter } from '@/i18n/navigation';
import { catalogueQuery } from '@/lib/filters';

/**
 * Native GET form that also works without JavaScript. With it, lists and
 * checkboxes apply at once and empty fields stay out of the address.
 */
export function FilterForm({ id, label, children, className }: { id: string; label: string; children: ReactNode; className?: string }) {
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const params = useSearchParams();
  const locale = useLocale();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);

  // A removed filter chip or the back button changes the address, not the fields.
  useEffect(() => {
    for (const field of form.current?.elements ?? []) {
      if (field instanceof HTMLInputElement && field.type === 'checkbox') {
        field.checked = params.getAll(field.name).flatMap((value) => value.split(',')).includes(field.value);
      } else if ((field instanceof HTMLInputElement || field instanceof HTMLSelectElement) && field.name) {
        field.value = params.get(field.name) ?? (field.name === 'sort' ? 'popularity' : '');
      }
    }
  }, [params]);

  return (
    <form
      ref={form}
      id={id}
      action={`/${locale}/fish`}
      aria-busy={pending}
      className={className}
      onChange={(event) => {
        const field = event.target;
        if (field instanceof HTMLSelectElement || (field instanceof HTMLInputElement && field.type === 'checkbox')) {
          event.currentTarget.requestSubmit();
        }
      }}
      onSubmit={(event) => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const query = catalogueQuery(Object.fromEntries([...new Set(fields.keys())].map((key) => [key, fields.getAll(key).map(String)])));
        startTransition(() => router.push(`/fish${query.size ? `?${query}` : ''}`, { scroll: false }));
      }}
    >
      <button type="button" aria-expanded={open} aria-controls={`${id}-fields`} onClick={() => setOpen(!open)} className="button-quiet w-full lg:hidden">
        {label}
      </button>
      <div id={`${id}-fields`} className={open ? undefined : 'max-lg:hidden'}>
        {children}
      </div>
    </form>
  );
}
