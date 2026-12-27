import { AsyncLocalStorage } from 'node:async_hooks';
import type { Locale } from '@aquafy/database';
import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

const storage = new AsyncLocalStorage<Locale>();

const zodErrors = { en: z.locales.en().localeError, pt: z.locales.ptBR().localeError };
z.config({ customError: (issue) => zodErrors[currentLocale()](issue) });

export const currentLocale = (): Locale => storage.getStore() ?? 'en';

/** `?locale=` wins over the Accept-Language header. */
export function localeMiddleware(request: Request, response: Response, next: NextFunction) {
  const asked = typeof request.query.locale === 'string' ? request.query.locale : request.acceptsLanguages()[0];
  const locale = /^pt\b/i.test(asked ?? '') ? 'pt' : 'en';
  response.setHeader('Content-Language', locale === 'pt' ? 'pt-BR' : 'en');
  response.vary('Accept-Language');
  storage.run(locale, next);
}
