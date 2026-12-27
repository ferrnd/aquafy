import { z } from 'zod';
import { localeQuery } from '../common/schemas.js';
import { fishCard, image } from '../fish/fish.schemas.js';

export const LEVELS = ['easy', 'medium', 'hard'] as const;

export const question = z
  .object({
    kind: z.enum(['PHOTO', 'WATER', 'IUCN', 'FAMILY', 'LARGEST']),
    subject: fishCard.describe('The species behind the right answer'),
    photo: image.nullable(),
    options: z.array(z.string()).describe('Species ids, IUCN categories, family names or types of water, by kind'),
    optionFish: z.array(fishCard).describe('Species named by the options, when they are ids'),
    answer: z.int().describe('Index of the right option'),
  })
  .meta({ id: 'QuizQuestion' });

export const quizQuery = localeQuery.extend({
  level: z.enum(LEVELS).default('easy'),
  count: z.coerce.number().int().min(5).max(20).default(10),
});
