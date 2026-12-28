import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module.js';
import { config } from './config.js';
import { createDocument, setup } from './setup.js';

const app = setup(await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true }));
app.useLogger(app.get(Logger));
SwaggerModule.setup('api/docs', app, createDocument(app), { jsonDocumentUrl: 'api/docs/openapi.json' });
// Vercel calls the handler below instead of opening a port.
if (process.env.VERCEL) await app.init();
else await app.listen(config.API_PORT);

export default app.getHttpAdapter().getInstance() as unknown;
