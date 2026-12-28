import type { ReactNode } from 'react';

export function PageHeader({ title, lead, children }: { title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
  return (
    <div className="wrap pt-14 pb-10 md:pt-20 md:pb-14">
      <h1 className="giant max-w-6xl">{title}</h1>
      {lead && <p className="mt-6 max-w-2xl text-xl leading-relaxed text-muted">{lead}</p>}
      {children}
    </div>
  );
}

export function SectionHeading({ title, text, action }: { title: ReactNode; text?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
      <div>
        <h2 className="max-w-4xl text-[clamp(2rem,4.2vw,3.75rem)]">{title}</h2>
        {text && <p className="mt-4 max-w-2xl text-lg text-muted">{text}</p>}
      </div>
      {action}
    </div>
  );
}
