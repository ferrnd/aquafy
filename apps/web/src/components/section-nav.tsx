'use client';

import { useEffect, useState } from 'react';

/** Table of contents that marks the section on screen. */
export function SectionNav({ label, items }: { label: string; items: { id: string; label: string }[] }) {
  const [active, setActive] = useState(items[0]?.id);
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
  return (
    <nav aria-label={label} className="sticky top-16 z-20 -mx-[clamp(1rem,4vw,3rem)] overflow-x-auto border-b border-line bg-white px-[clamp(1rem,4vw,3rem)] lg:top-24 lg:mx-0 lg:border-0 lg:px-0">
      <ul className="flex gap-5 lg:flex-col lg:gap-0">
        {items.map((item) => (
          <li key={item.id} className="shrink-0">
            <a
              href={`#${item.id}`}
              aria-current={item.id === active ? 'location' : undefined}
              className="block border-b-2 border-transparent py-3 text-[0.95rem] text-muted hover:text-teal aria-[current]:border-teal aria-[current]:font-semibold aria-[current]:text-ink lg:border-b-0 lg:border-l-2 lg:border-line lg:py-1.5 lg:pl-4"
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
