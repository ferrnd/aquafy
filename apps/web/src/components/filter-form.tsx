'use client';

import { useSearchParams } from 'next/navigation';
import { useLocale } from 'next-intl';
import { useEffect, useEffectEvent, useRef, useState, useTransition, type ReactNode } from 'react';
import { useRouter } from '@/i18n/navigation';
import { catalogueQuery, chosenGroup } from '@/lib/filters';

const isText = (field: Element): field is HTMLInputElement => field instanceof HTMLInputElement && field.type !== 'checkbox' && field.type !== 'radio';

/** Whether someone changed the field since the server wrote it. */
function isTouched(field: Element) {
  if (field instanceof HTMLSelectElement) return field.selectedIndex !== Math.max(0, [...field.options].findIndex((option) => option.defaultSelected));
  // The value of a checkbox never changes, nor does the mark of a text field.
  return field instanceof HTMLInputElement && (field.value !== field.defaultValue || field.checked !== field.defaultChecked);
}

/**
 * Native GET form that also works without JavaScript. With it, every field
 * applies while it changes and empty ones stay out of the address. Fields
 * elsewhere on the page join in through their `form` attribute.
 */
export function FilterForm({ id, label, children, className }: { id: string; label: string; children: ReactNode; className?: string }) {
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const params = useSearchParams();
  const locale = useLocale();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const loaded = useRef(false);

  // A removed filter chip or the back button changes the address, not the fields.
  useEffect(() => {
    // The server already wrote the fields of the first address.
    if (!loaded.current) {
      loaded.current = true;
      return;
    }
    for (const field of form.current?.elements ?? []) {
      // The answer to "sha" must not undo the "shark" typed meanwhile.
      if (field === document.activeElement && isText(field)) continue;
      if (field instanceof HTMLInputElement && field.type === 'checkbox') {
        field.checked = params.getAll(field.name).flatMap((value) => value.split(',')).includes(field.value);
      } else if (field instanceof HTMLInputElement && field.type === 'radio') {
        field.checked = field.value === (field.name === 'group' ? chosenGroup(params) : (params.get(field.name) ?? ''));
      } else if ((field instanceof HTMLInputElement || field instanceof HTMLSelectElement) && field.name) {
        field.value = params.get(field.name) ?? (field.name === 'sort' ? 'popularity' : '');
      }
    }
  }, [params]);

  const apply = (method: 'push' | 'replace') => {
    const fields = new FormData(form.current!);
    const query = catalogueQuery(Object.fromEntries([...new Set(fields.keys())].map((key) => [key, fields.getAll(key).map(String)])));
    startTransition(() => router[method](`/species${query.size ? `?${query}` : ''}`, { scroll: false }));
  };
  const onFieldInput = useEffectEvent(apply);

  // React events do not reach the form from the fields outside it.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const onInput = ({ target: field }: Event) => {
      if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement) || field.form !== form.current) return;
      clearTimeout(timer);
      if (!isText(field)) return onFieldInput('push');
      // Half a family name matches no family.
      if (field.list && field.value && ![...field.list.options].some((option) => option.value.toLowerCase() === field.value.toLowerCase())) return;
      timer = setTimeout(() => onFieldInput('replace'), 250);
    };
    document.addEventListener('input', onInput);
    // Someone can choose a filter before the page finishes loading.
    if ([...form.current!.elements].some(isTouched)) onFieldInput('push');
    return () => {
      clearTimeout(timer);
      document.removeEventListener('input', onInput);
    };
  }, []);

  return (
    <form
      ref={form}
      id={id}
      action={`/${locale}/species`}
      aria-busy={pending}
      className={className}
      onSubmit={(event) => {
        event.preventDefault();
        apply('push');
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
