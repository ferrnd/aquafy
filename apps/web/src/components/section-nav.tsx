'use client';

import { useEffect, useRef, useState } from 'react';

/** Table of contents that marks the section on screen. */
export function SectionNav({ label, items }: { label: string; items: { id: string; label: string }[] }) {
  const [active, setActive] = useState(items[0]?.id);
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: '-15% 0px -75% 0px' },
    );
    for (const item of items) {
      const section = document.getElementById(item.id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, [items]);
  // On a phone the list is a strip, and the current section can be out of sight.
  useEffect(() => {
    const link = nav.current?.querySelector<HTMLElement>('[aria-current]');
    if (link) nav.current!.scrollTo({ left: link.offsetLeft - nav.current!.clientWidth / 2 + link.offsetWidth / 2 });
  }, [active]);
  return (
    <nav ref={nav} aria-label={label} className="max-lg:float sticky top-21 z-20 mt-4 overflow-x-auto max-lg:rounded-full max-lg:p-1.5 lg:top-26 lg:mt-0">
      <ul className="flex gap-1 lg:flex-col">
        {items.map((item) => (
          <li key={item.id} className="shrink-0">
            <a
              href={`#${item.id}`}
              aria-current={item.id === active ? 'location' : undefined}
              className="block rounded-full px-4 py-2 text-[0.95rem] text-muted transition-colors hover:text-ink aria-[current]:bg-ink aria-[current]:font-semibold aria-[current]:text-ground"
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
