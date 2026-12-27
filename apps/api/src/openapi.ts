import 'reflect-metadata';
import { writeFileSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { createDocument, setup } from './setup.js';

/** Writes openapi.json, from which the web app generates its types. */
const app = setup(await NestFactory.create<NestExpressApplication>(AppModule, { logger: ['error', 'warn'] }));
writeFileSync('openapi.json', `${JSON.stringify(createDocument(app), null, 2)}\n`);
await app.close();
