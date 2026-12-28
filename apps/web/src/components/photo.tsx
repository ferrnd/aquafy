'use client';

import NextImage, { type ImageProps } from 'next/image';
import { photoLoader } from '@/lib/photo';

/** Species photo or cutout served straight from its host, in the size the screen needs. */
export function Photo({ alt, ...props }: Omit<ImageProps, 'loader'>) {
  return <NextImage {...props} alt={alt} loader={photoLoader} />;
}
