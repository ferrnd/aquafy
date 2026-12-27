import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { expect, it, vi } from 'vitest';

it('limits each client but not the web server', async () => {
  vi.stubEnv('RATE_LIMIT_PER_MINUTE', '3');
  const { AppModule } = await import('../src/app.module.js');
  const { setup } = await import('../src/setup.js');
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = setup(module.createNestApplication<NestExpressApplication>({ logger: false }));
  await app.init();
  try {
    const get = () => request(app.getHttpServer()).get('/api/v1/sources');
    for (let i = 0; i < 3; i++) await get().expect(200);
    const { body } = await get().expect(429);
    expect(body.error.code).toBe('TOO_MANY_REQUESTS');
    await get().set('x-internal-key', 'test-internal-key-0123456789').expect(200);
  } finally {
    await app.close();
  }
});
