import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { z } from 'zod';

const envFile = resolve(import.meta.dirname, '../../../.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const optionalKey = z.string().trim().min(16).optional();

export const config = z
  .object({
    DATABASE_URL: z.string().min(1),
    API_PORT: z.coerce.number().int().default(4000),
    CORS_ORIGINS: z
      .string()
      .default('http://localhost:3000')
      .transform((value) => value.split(',').map((origin) => origin.trim())),
    RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(120),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),
    ADMIN_API_KEY: optionalKey,
    INTERNAL_API_KEY: optionalKey,
    LOG_LEVEL: z.string().default('info'),
  })
  .parse(Object.fromEntries(Object.entries(process.env).filter(([, value]) => value !== '')));
