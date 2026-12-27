'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import type { Image } from '@/lib/client-api';
import { CloseIcon, NextIcon, PreviousIcon } from './icons';
import { Photo } from './photo';

export function Gallery({ images, name }: { images: Image[]; name: string }) {
  const t = useTranslations('fish.gallery');
  const dialog = useRef<HTMLDialogElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const current = index === null ? null : images[index]!;
  const alt = (image: Image) =>
    image.place ? t('altPlace', { name, place: image.place, author: image.author }) : t('alt', { name, author: image.author });
  const move = (step: number) => setIndex((value) => ((value ?? 0) + step + images.length) % images.length);

  useEffect(() => {
    if (index !== null && !dialog.current?.open) dialog.current?.showModal();
  }, [index]);

  return (
    <>
      <div ref={strip} className="grid auto-rows-[11rem] grid-cols-2 gap-2 md:auto-rows-[15rem] md:grid-cols-4">
        {images.map((image, position) => (
          <button
            key={image.url}
            type="button"
            onClick={() => setIndex(position)}
            aria-label={t('open', { number: position + 1, total: images.length })}
            className={`relative overflow-hidden rounded-[3px] bg-foam ${position === 0 ? 'col-span-2 row-span-2' : ''}`}
          >
            <Photo src={image.url} alt={alt(image)} fill sizes={position === 0 ? '(min-width: 768px) 640px, 100vw' : '(min-width: 768px) 320px, 50vw'} className="object-cover transition-transform duration-300 hover:scale-[1.03]" />
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        aria-label={name}
        onClose={() => {
          const opened = index;
          setIndex(null);
          if (opened !== null) strip.current?.querySelectorAll('button')[opened]?.focus();
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') move(1);
          if (event.key === 'ArrowLeft') move(-1);
        }}
        className="on-dark m-0 h-dvh max-h-none w-screen max-w-none bg-abyss text-white"
      >
        {current && (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between px-4 py-2">
              <p aria-live="polite">{t('count', { number: index! + 1, total: images.length })}</p>
              <button type="button" aria-label={t('close')} onClick={() => dialog.current?.close()} className="grid size-11 place-items-center">
                <CloseIcon />
              </button>
            </div>
            <div className="relative min-h-0 flex-1">
              <Photo key={current.url} src={current.url} alt={alt(current)} fill sizes="100vw" className="object-contain" />
              {images.length > 1 && (
                <>
                  <button type="button" aria-label={t('previous')} onClick={() => move(-1)} className="absolute top-1/2 left-2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-abyss/75">
                    <PreviousIcon />
                  </button>
                  <button type="button" aria-label={t('next')} onClick={() => move(1)} className="absolute top-1/2 right-2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-abyss/75">
                    <NextIcon />
                  </button>
                </>
              )}
            </div>
            <PhotoCredit image={current} className="p-4 text-center" />
          </div>
        )}
      </dialog>
    </>
  );
}

export function PhotoCredit({ image, className = '' }: { image: Image; className?: string }) {
  const t = useTranslations('fish.gallery');
  const stage = image.lifeStage && t(image.lifeStage === 'JUVENILE' ? 'juvenile' : 'adult');
  return (
    <p className={`text-[0.9rem] ${className}`}>
      {[image.author, image.place, stage, image.takenAt?.slice(0, 4)].filter(Boolean).join(', ')}
      {'. '}
      {image.licenseUrl ? (
        <a href={image.licenseUrl} rel="license noreferrer" className="underline">
          {image.license}
        </a>
      ) : (
        image.license
      )}
      {'. '}
      <a href={image.sourceUrl} rel="noreferrer" className="underline">
        {t('view')} ({image.sourceName})
      </a>
    </p>
  );
}
