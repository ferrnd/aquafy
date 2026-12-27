import { StandardSchemaValidationPipe, VersioningType } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import compression from 'compression';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { ApiError, ErrorFilter } from './common/errors.js';
import { localeMiddleware } from './common/locale.js';
import { config } from './config.js';

/** Shared by the server, the tests and the OpenAPI export. */
export function setup(app: NestExpressApplication) {
  app.set('trust proxy', config.TRUST_PROXY_HOPS);
  app.disable('x-powered-by');
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(compression());
  app.use(localeMiddleware);
  app.use((request: Request, response: Response, next: NextFunction) => {
    // The catalogue changes with imports, not by the minute.
    if (request.method === 'GET') {
      response.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=3600');
    }
    next();
  });
  app.enableCors({ origin: config.CORS_ORIGINS, methods: ['GET', 'POST', 'PATCH', 'DELETE'] });
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.useGlobalPipes(
    new StandardSchemaValidationPipe({
      exceptionFactory: (issues) =>
        new ApiError(
          'VALIDATION_FAILED',
          400,
          issues.slice(0, 20).map((issue) => ({
            path: (issue.path ?? []).map((part) => String(typeof part === 'object' ? part.key : part)).join('.'),
            message: issue.message,
          })),
        ),
    }),
  );
  app.useGlobalFilters(new ErrorFilter());
  app.enableShutdownHooks();
  return app;
}

export function createDocument(app: NestExpressApplication) {
  return SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Aquafy API')
      .setDescription(
        'Bilingual catalogue of the fishes of the world. Send `Accept-Language: pt-BR` or `?locale=pt-BR` for Portuguese texts and messages.',
      )
      .setVersion('1')
      .setLicense('MIT (code). Data keeps the license of each source', 'https://github.com/ferrnd/aquafy/blob/main/docs/data-sources.md')
      .addApiKey({ type: 'apiKey', in: 'header', name: 'x-api-key' }, 'admin')
      .build(),
  );
}
