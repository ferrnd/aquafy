import type { ReactNode } from 'react';

export function PageHeader({ title, lead, children }: { title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
  return (
    <div className="wrap pt-10 pb-8 md:pt-14">
      <h1 className="max-w-4xl text-4xl md:text-5xl">{title}</h1>
      {lead && <p className="mt-4 max-w-2xl text-lg text-muted">{lead}</p>}
      {children}
    </div>
  );
}

export function SectionHeading({ title, text, action }: { title: ReactNode; text?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
      <div>
        <h2 className="text-3xl md:text-4xl">{title}</h2>
        {text && <p className="mt-2 max-w-2xl text-muted">{text}</p>}
      </div>
      {action}
    </div>
  );
}
