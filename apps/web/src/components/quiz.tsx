'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Link } from '@/i18n/navigation';
import { clientApi, type QuizQuestion } from '@/lib/client-api';
import { displayName } from '@/lib/names';
import { FishArt, tintOf } from './fish-art';
import { PhotoCredit } from './gallery';
import { Photo } from './photo';

const LEVELS = ['easy', 'medium', 'hard'] as const;
type Level = (typeof LEVELS)[number];
type State =
  | { step: 'start' }
  | { step: 'loading' }
  | { step: 'failed' }
  | { step: 'playing'; questions: QuizQuestion[]; index: number; chosen: number | null; score: number }
  | { step: 'done'; total: number; score: number };

const bestKey = (level: Level) => `aquafy.quiz.${level}`;
const readBest = (level: Level) => {
  try {
    return Number(localStorage.getItem(bestKey(level))) || 0;
  } catch {
    return 0;
  }
};

export function Quiz() {
  const t = useTranslations('quiz');
  const e = useTranslations('enums');
  const locale = useLocale();
  const [level, setLevel] = useState<Level>('easy');
  const [state, setState] = useState<State>({ step: 'start' });
  const [best, setBest] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const position = state.step === 'playing' ? state.index : state.step;

  // A new question replaces the old one, so focus moves to it.
  useEffect(() => {
    if (position !== 'start' && position !== 'loading') heading.current?.focus();
  }, [position]);

  const start = async () => {
    setState({ step: 'loading' });
    try {
      const questions = await clientApi<QuizQuestion[]>(`/quiz?level=${level}&count=10&locale=${locale}`);
      setState({ step: 'playing', questions, index: 0, chosen: null, score: 0 });
    } catch {
      setState({ step: 'failed' });
    }
  };

  if (state.step === 'start' || state.step === 'loading') {
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void start();
        }}
      >
        <fieldset disabled={state.step === 'loading'}>
          <legend className="mb-3 text-lg font-medium">{t('level')}</legend>
          <div className="grid gap-3 md:grid-cols-3">
            {LEVELS.map((value) => (
              <label key={value} className="panel cursor-pointer border-2 border-transparent bg-plate p-6 transition-colors hover:bg-foam has-checked:border-accent has-checked:bg-foam has-focus-visible:outline-3 has-focus-visible:outline-accent">
                <input type="radio" name="level" value={value} checked={level === value} onChange={() => setLevel(value)} className="sr-only" />
                <span className="title block text-3xl">{t(`levels.${value}`)}</span>
                <span className="mt-1 block text-muted">{t(`levelText.${value}`)}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="button mt-6" aria-busy={state.step === 'loading'}>
          {t(state.step === 'loading' ? 'loading' : 'start')}
        </button>
      </form>
    );
  }

  if (state.step === 'failed') {
    return (
      <div>
        <h2 ref={heading} tabIndex={-1} className="text-2xl outline-none">
          {t('failed')}
        </h2>
        <button type="button" onClick={start} className="button mt-5">
          {t('retry')}
        </button>
      </div>
    );
  }

  if (state.step === 'done') {
    const share = state.score / state.total;
    return (
      <div>
        <h2 ref={heading} tabIndex={-1} className="giant outline-none">
          {t('result', { score: state.score, total: state.total })}
        </h2>
        <p className="mt-3 text-lg">{t(`resultText.${share < 0.5 ? 'low' : share < 0.8 ? 'mid' : 'high'}`)}</p>
        <p className="mt-1 text-muted">{t('best', { score: best })}</p>
        <button type="button" onClick={() => setState({ step: 'start' })} className="button mt-6">
          {t('again')}
        </button>
      </div>
    );
  }

  const { questions, index, chosen, score } = state;
  const question = questions[index]!;
  const name = displayName(question.subject, locale);
  const option = (value: string) => {
    if (question.kind === 'WATER') return e(`water.${value as 'FRESH'}`);
    if (question.kind === 'IUCN') return e(`iucn.${value as 'LC'}`);
    const fish = question.optionFish.find((item) => String(item.id) === value);
    return fish ? displayName(fish, locale) : value;
  };
  const answer = (value: number) => setState({ ...state, chosen: value, score: score + Number(value === question.answer) });
  const next = () => {
    if (index + 1 < questions.length) return setState({ ...state, index: index + 1, chosen: null });
    const record = Math.max(readBest(level), score);
    try {
      localStorage.setItem(bestKey(level), String(record));
    } catch {
      // Without storage the record lasts only for this result.
    }
    setBest(record);
    setState({ step: 'done', total: questions.length, score });
  };

  return (
    <div>
      <div className="flex justify-between text-muted">
        <p>{t('progress', { number: index + 1, total: questions.length })}</p>
        <p>{t('score', { count: score })}</p>
      </div>
      <div aria-hidden="true" className="mt-2 h-1.5 rounded-full bg-line">
        <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${((index + 1) / questions.length) * 100}%` }} />
      </div>
      <h2 ref={heading} tabIndex={-1} className="mt-8 text-3xl outline-none md:text-4xl">
        {t(`questions.${question.kind}`, { name })}
      </h2>
      <div className={question.kind === 'LARGEST' ? '' : 'mt-6 grid gap-8 md:grid-cols-2'}>
        {question.photo && question.kind !== 'LARGEST' ? (
          <figure>
            <div className="relative aspect-[4/3] panel overflow-hidden bg-foam">
              <Photo key={question.photo.url} src={question.photo.url} alt={question.kind === 'PHOTO' ? t('photoAlt') : name} fill sizes="(min-width: 768px) 600px, 100vw" className="object-cover" />
            </div>
            {/* The credit may name the species in its link, so it waits for the answer. */}
            {(question.kind !== 'PHOTO' || chosen !== null) && <PhotoCredit image={question.photo} className="mt-2 text-muted" />}
          </figure>
        ) : (
          question.kind !== 'LARGEST' && (
            <div className="grid aspect-[4/3] min-h-0 grid-rows-[minmax(0,1fr)] tint panel place-items-center p-8" style={tintOf(question.subject)}>
              <FishArt fish={question.subject} sizes="500px" className="max-h-full" />
            </div>
          )
        )}
        <div>
          <ul className={question.kind === 'LARGEST' ? 'mt-6 grid gap-3 sm:grid-cols-2' : 'space-y-3'}>
            {question.options.map((value, position) => {
              const fish = question.kind === 'LARGEST' && question.optionFish.find((item) => String(item.id) === value);
              const isRight = chosen !== null && position === question.answer;
              const isWrong = chosen === position && position !== question.answer;
              return (
                <li key={value}>
                  <button
                    type="button"
                    disabled={chosen !== null}
                    onClick={() => answer(position)}
                    className={`flex min-h-14 w-full items-center gap-4 rounded-3xl border-2 px-5 py-3 text-left text-lg transition-colors disabled:cursor-default ${
                      isRight ? 'border-accent bg-foam font-semibold' : isWrong ? 'border-danger bg-danger-soft' : 'border-line enabled:hover:border-accent enabled:hover:bg-plate'
                    }`}
                  >
                    {fish && (
                      <span className="grid h-16 w-28 shrink-0 place-items-center">
                        <FishArt fish={fish} sizes="112px" decorative className="max-h-16" />
                      </span>
                    )}
                    {option(value)}
                  </button>
                </li>
              );
            })}
          </ul>
          <div role="status" className="mt-6">
            {chosen !== null && (
              <p className="text-lg font-medium">{chosen === question.answer ? t('right') : t('wrong', { answer: option(question.options[question.answer]!) })}</p>
            )}
          </div>
          {chosen !== null && (
            <div className="mt-3 flex flex-wrap items-center gap-5">
              <button type="button" onClick={next} className="button">
                {t(index + 1 < questions.length ? 'next' : 'finish')}
              </button>
              <Link href={`/species/${question.subject.slug}`} target="_blank" className="text-link">
                {t('about', { name })}
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
