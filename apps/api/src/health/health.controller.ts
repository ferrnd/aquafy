import type { PrismaClient } from '@aquafy/database';
import { Controller, Get, Header, HttpStatus, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import type { Response } from 'express';
import { z } from 'zod';
import { Docs } from '../common/docs.js';
import { InjectPrisma } from '../common/prisma.js';

const health = z.object({ status: z.enum(['ok', 'unavailable']), uptimeSeconds: z.int() });

@ApiTags('About the data')
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(@InjectPrisma() private readonly prisma: PrismaClient) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @Docs('Answers 503 when the database is out of reach', health)
  async check(@Res({ passthrough: true }) response: Response) {
    const reachable = await this.prisma.$queryRaw`SELECT 1`.then(
      () => true,
      () => false,
    );
    response.status(reachable ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE);
    return { status: reachable ? 'ok' : 'unavailable', uptimeSeconds: Math.round(process.uptime()) };
  }
}
