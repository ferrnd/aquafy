import { z } from 'zod';

export const localeQuery = z.object({
  locale: z.enum(['en', 'pt', 'pt-BR']).optional().describe('Overrides the Accept-Language header'),
});

export const pageQuery = localeQuery.extend({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(24),
});

export const idParam = z.object({ id: z.coerce.number().int().positive().max(2 ** 31 - 1) });

/** Accepts `?key=A&key=B` and `?key=A,B`. */
export const list = <T extends z.ZodType>(item: T) =>
  z.preprocess(
    (value) => (value === undefined ? undefined : [value].flat().flatMap((part) => String(part).split(',')).filter(Boolean)),
    z.array(item).max(50).optional(),
  );

export const flag = z
  .enum(['true', 'false'])
  .transform((value) => value === 'true')
  .optional();

export const names = z.object({ en: z.string().nullable(), pt: z.string().nullable() });

export const pageMeta = z
  .object({ page: z.int(), perPage: z.int(), total: z.int(), totalPages: z.int() })
  .meta({ id: 'PageMeta' });

export const dataOf = <T extends z.ZodType>(data: T) => z.object({ data });
export const pageOf = <T extends z.ZodType>(item: T) => z.object({ data: z.array(item), meta: pageMeta });

export const errorBody = z
  .object({
    error: z.object({
      code: z.string(),
      message: z.string(),
      details: z.array(z.object({ path: z.string(), message: z.string() })),
      requestId: z.string().nullable(),
    }),
  })
  .meta({ id: 'Error' });

export const paginate = (page: number, perPage: number, total: number) => ({
  page,
  perPage,
  total,
  totalPages: Math.ceil(total / perPage),
});
