import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Locale } from '@aquafy/database';
import type { Request, Response } from 'express';
import { currentLocale } from './locale.js';

const MESSAGES = {
  VALIDATION_FAILED: { en: 'Some parameters are invalid.', pt: 'Alguns parâmetros são inválidos.' },
  BAD_REQUEST: { en: 'The request could not be understood.', pt: 'Não foi possível entender a requisição.' },
  UNAUTHORIZED: { en: 'A valid API key is required.', pt: 'É necessária uma chave de API válida.' },
  WRITES_DISABLED: {
    en: 'This server is read-only. Set ADMIN_API_KEY to manage species.',
    pt: 'Este servidor é somente leitura. Defina ADMIN_API_KEY para gerenciar espécies.',
  },
  NOT_FOUND: { en: 'This address does not exist.', pt: 'Este endereço não existe.' },
  SPECIES_NOT_FOUND: { en: 'Species not found.', pt: 'Espécie não encontrada.' },
  FAMILY_NOT_FOUND: { en: 'Family not found.', pt: 'Família não encontrada.' },
  HABITAT_NOT_FOUND: { en: 'Habitat not found.', pt: 'Habitat não encontrado.' },
  LEGEND_NOT_FOUND: { en: 'Legend not found.', pt: 'Lenda não encontrada.' },
  SPECIES_EXISTS: {
    en: 'A species with this scientific name already exists.',
    pt: 'Já existe uma espécie com este nome científico.',
  },
  TOO_MANY_REQUESTS: {
    en: 'Too many requests. Wait a moment and try again.',
    pt: 'Requisições demais. Aguarde um momento e tente de novo.',
  },
  INTERNAL_ERROR: { en: 'Something went wrong on our side.', pt: 'Algo deu errado do nosso lado.' },
} satisfies Record<string, Record<Locale, string>>;

export type ErrorCode = keyof typeof MESSAGES;

export interface ErrorDetail {
  path: string;
  message: string;
}

export class ApiError extends HttpException {
  constructor(
    readonly code: ErrorCode,
    status: HttpStatus,
    readonly details?: ErrorDetail[],
  ) {
    super(code, status);
  }
}

export const notFound = (code: ErrorCode) => new ApiError(code, HttpStatus.NOT_FOUND);

const CODE_BY_STATUS: Record<number, ErrorCode> = {
  401: 'UNAUTHORIZED',
  404: 'NOT_FOUND',
  429: 'TOO_MANY_REQUESTS',
};

/** Every error leaves the API in the same envelope and never exposes internals. */
@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(ErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const request = http.getRequest<Request & { id?: string }>();
    const response = http.getResponse<Response>();
    // Express raises plain errors with a `status` for malformed URLs and bodies.
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : ((exception as { status?: number } | null)?.status ?? 500);
    if (status >= 500) this.logger.error(exception);
    const code =
      exception instanceof ApiError
        ? exception.code
        : (CODE_BY_STATUS[status] ?? (status < 500 ? 'BAD_REQUEST' : 'INTERNAL_ERROR'));
    response
      .status(status)
      .setHeader('Cache-Control', 'no-store')
      .json({
        error: {
          code,
          message: MESSAGES[code][currentLocale()],
          details: exception instanceof ApiError ? (exception.details ?? []) : [],
          requestId: request.id ?? null,
        },
      });
  }
}
