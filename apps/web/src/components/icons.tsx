import type { SVGProps } from 'react';

const icon = (path: string) =>
  function Icon(props: SVGProps<SVGSVGElement>) {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
        <path d={path} />
      </svg>
    );
  };

export const SearchIcon = icon('M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Zm4.7-1.8L20 20');
export const HeartIcon = icon('M12 20S4 15.2 4 9.4A4.4 4.4 0 0 1 12 6.8a4.4 4.4 0 0 1 8 2.6C20 15.2 12 20 12 20Z');
export const MenuIcon = icon('M4 7h16M4 12h16M4 17h16');
export const CloseIcon = icon('M6 6l12 12M18 6 6 18');
export const PreviousIcon = icon('M15 5l-7 7 7 7');
export const NextIcon = icon('M9 5l7 7-7 7');
export const ShuffleIcon = icon('M4 7h3.5c5 0 5 10 10 10H20m0 0-3-3m3 3-3 3M4 17h3.5c1.6 0 2.7-1 3.6-2.4M14 9.2c.9-1.3 1.9-2.2 3.5-2.2H20m0 0-3-3m3 3-3 3');
export const WarningIcon = icon('M12 4 2.8 19.5h18.4L12 4Zm0 6v4.5m0 2.5v.01');
export const LinkIcon = icon('M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1');
export const CheckIcon = icon('M5 12.5 10 17.5 19.5 7');
