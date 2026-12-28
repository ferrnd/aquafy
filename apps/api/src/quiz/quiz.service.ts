import type { PrismaClient } from '@aquafy/database';
import { Injectable } from '@nestjs/common';
import type { z } from 'zod';
import { InjectPrisma } from '../common/prisma.js';
import { CARD, toCard, toImage } from '../fish/fish.mapper.js';
import type { FishCard } from '../fish/fish.schemas.js';
import type { LEVELS, question } from './quiz.schemas.js';

type Question = z.output<typeof question>;
interface Fish extends FishCard {
  photo: Question['photo'];
}

/** Harder levels draw from less famous species and use closer relatives as wrong answers. */
const POOL = { easy: 80, medium: 400, hard: 2000 } as const;

export function shuffle<T>(items: readonly T[], random = Math.random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

function build(kind: Question['kind'], pool: Fish[], level: keyof typeof POOL): Question | null {
  const subject = pool[0]!;
  const ask = (answer: string, wrong: string[], extra: Partial<Question> = {}): Question | null => {
    const options = shuffle([answer, ...new Set(wrong.filter((option) => option !== answer))].slice(0, 4));
    if (options.length < 2) return null;
    return { kind, subject, photo: null, optionFish: [], options, answer: options.indexOf(answer), ...extra };
  };
  const others = shuffle(pool.slice(1));
  switch (kind) {
    case 'PHOTO': {
      const relatives = level === 'hard' ? others.filter((fish) => fish.family.name === subject.family.name) : [];
      const optionFish = [subject, ...new Set([...relatives, ...others])].slice(0, 4);
      return ask(
        String(subject.id),
        optionFish.slice(1).map((fish) => String(fish.id)),
        { optionFish, photo: subject.photo },
      );
    }
    case 'LARGEST': {
      const sizes: Fish[] = [];
      // Sizes at least 30% apart leave no doubt about the answer.
      for (const fish of [subject, ...others]) {
        const clear = sizes.every((other) => {
          const [small, large] = [other.maxLengthCm!, fish.maxLengthCm ?? 0].sort((a, b) => a - b) as [number, number];
          return small > 0 && large / small >= 1.3;
        });
        if (fish.maxLengthCm && clear) sizes.push(fish);
        if (sizes.length === 4) break;
      }
      if (sizes.length < 4) return null;
      const largest = sizes.reduce((a, b) => (a.maxLengthCm! > b.maxLengthCm! ? a : b));
      return ask(
        String(largest.id),
        sizes.filter((fish) => fish !== largest).map((fish) => String(fish.id)),
        { subject: largest, optionFish: sizes },
      );
    }
    case 'IUCN':
      if (['NE', 'DD'].includes(subject.iucn)) return null;
      return ask(subject.iucn, shuffle(['CR', 'EN', 'VU', 'NT', 'LC'].filter((category) => category !== subject.iucn)));
    case 'FAMILY':
      return ask(
        subject.family.name,
        others.map((fish) => fish.family.name),
      );
    case 'WATER': {
      const waters = subject.waters.join('+');
      return ask(waters, shuffle(['FRESH', 'SALT', 'FRESH+BRACKISH+SALT'].filter((option) => option !== waters)));
    }
  }
}

@Injectable()
export class QuizService {
  constructor(@InjectPrisma() private readonly prisma: PrismaClient) {}

  async questions(level: (typeof LEVELS)[number], count: number): Promise<Question[]> {
    const ids = await this.prisma.fishSpecies.findMany({
      where: { group: 'FISH', images: { some: { kind: 'PHOTO' } }, maxLengthCm: { not: null } },
      select: { id: true },
      orderBy: [{ popularity: 'desc' }, { id: 'asc' }],
      take: POOL[level],
    });
    const sample = shuffle(ids)
      .slice(0, Math.max(60, count * 6))
      .map((row) => row.id);
    const [rows, photos] = await Promise.all([
      this.prisma.fishSpecies.findMany({ where: { id: { in: sample } }, select: CARD }),
      this.prisma.speciesImage.findMany({
        where: { speciesId: { in: sample }, kind: 'PHOTO' },
        orderBy: [{ speciesId: 'asc' }, { position: 'asc' }],
        distinct: ['speciesId'],
      }),
    ]);
    const photoOf = new Map(photos.map((photo) => [photo.speciesId, toImage(photo)]));
    let pool: Fish[] = shuffle(rows.map((row) => ({ ...toCard(row), photo: photoOf.get(row.id) ?? null })));

    const kinds: Question['kind'][] =
      level === 'easy' ? ['PHOTO', 'WATER', 'LARGEST'] : ['PHOTO', 'FAMILY', 'IUCN', 'LARGEST', 'WATER'];
    const questions: Question[] = [];
    // Every attempt moves one species to the end, so none is asked about twice in a row.
    for (let attempt = 0; questions.length < count && attempt < count * 5 && pool.length; attempt++) {
      const next = build(kinds[questions.length % kinds.length]!, pool, level);
      if (next && !questions.some((asked) => asked.subject.id === next.subject.id)) questions.push(next);
      pool = [...pool.slice(1), pool[0]!];
    }
    return questions;
  }
}
