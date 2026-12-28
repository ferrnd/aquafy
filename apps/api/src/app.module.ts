import { randomUUID } from 'node:crypto';
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';
import { RateLimitGuard } from './common/keys.js';
import { PrismaModule } from './common/prisma.js';
import { CompatibilityController } from './compatibility/compatibility.controller.js';
import { config } from './config.js';
import { CountriesController } from './countries/countries.controller.js';
import { FishController } from './fish/fish.controller.js';
import { FishService } from './fish/fish.service.js';
import { GlossaryController } from './glossary/glossary.controller.js';
import { HabitatsController } from './habitats/habitats.controller.js';
import { HabitatsService } from './habitats/habitats.service.js';
import { HealthController } from './health/health.controller.js';
import { LegendsController } from './legends/legends.controller.js';
import { QuizController } from './quiz/quiz.controller.js';
import { QuizService } from './quiz/quiz.service.js';
import { SourcesController } from './sources/sources.controller.js';
import { StatisticsController } from './statistics/statistics.controller.js';
import { TaxonomyController } from './taxonomy/taxonomy.controller.js';

@Module({
  imports: [
    PrismaModule,
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: config.RATE_LIMIT_PER_MINUTE }]),
    LoggerModule.forRoot({
      pinoHttp: {
        level: config.LOG_LEVEL,
        genReqId: () => randomUUID(),
        redact: ['req.headers["x-api-key"]', 'req.headers["x-internal-key"]', 'req.headers["x-vercel-oidc-token"]', 'req.headers.authorization', 'req.headers.cookie'],
      },
    }),
  ],
  controllers: [
    FishController,
    TaxonomyController,
    HabitatsController,
    CountriesController,
    CompatibilityController,
    GlossaryController,
    LegendsController,
    QuizController,
    StatisticsController,
    SourcesController,
    HealthController,
  ],
  providers: [FishService, HabitatsService, QuizService, { provide: APP_GUARD, useClass: RateLimitGuard }],
})
export class AppModule {}
