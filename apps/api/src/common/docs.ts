import { applyDecorators } from '@nestjs/common';
import { ApiBadRequestResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation } from '@nestjs/swagger';
import type { z } from 'zod';
import { errorBody } from './schemas.js';

/** Documents a read endpoint: summary, success schema and the errors it can return. */
export function Docs(summary: string, schema: z.ZodType, options: { notFound?: boolean } = {}) {
  return applyDecorators(
    ApiOperation({ summary }),
    ApiOkResponse({ description: 'Success', standardSchema: schema }),
    ApiBadRequestResponse({ description: 'Invalid parameters', standardSchema: errorBody }),
    ...(options.notFound ? [ApiNotFoundResponse({ description: 'Not found', standardSchema: errorBody })] : []),
  );
}
